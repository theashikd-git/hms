// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/service/DiagCashRegisterService.java
package com.hospital.hms.diagnostics.service;

import com.hospital.hms.audit.service.AuditLogService;
import com.hospital.hms.audit.util.DiffBuilder;
import com.hospital.hms.diagnostics.dto.CashCountSummary;
import com.hospital.hms.diagnostics.dto.CashRegisterSummary;
import com.hospital.hms.diagnostics.entity.DiagCashRegister;
import com.hospital.hms.diagnostics.repository.DiagBillRepository;
import com.hospital.hms.diagnostics.repository.DiagCashRegisterRepository;
import com.hospital.hms.diagnostics.repository.DiagRefundRequestRepository;
import com.hospital.hms.identity.entity.User;
import com.hospital.hms.identity.repository.UserRepository;
import com.hospital.hms.shared.exception.BusinessRuleException;
import com.hospital.hms.shared.exception.ResourceNotFoundException;
import com.hospital.hms.shared.security.CurrentUserProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Diagnostics' own start-of-shift "Open Cash Register" / end-of-shift
 * "Close Cash Register" / live "Cash Count" - structural mirror of
 * billing.CashRegisterService, kept as a fully separate register/session
 * per the explicit decision that Diagnostics does not share OPD's register.
 * DiagBillService.create() requires an open register for the current cashier.
 * Also backs Billing & Account's cash-handover receiving queue (V20) - same
 * blocking rule as OPD: a cashier can't open a new Diagnostics register
 * until Billing & Account has received their last closed one.
 * Named DiagCashRegisterService (not CashRegisterService) - see
 * DiagCashRegister for why the plain name would collide.
 */
@Service
public class DiagCashRegisterService {

    private final DiagCashRegisterRepository registers;
    private final DiagBillRepository bills;
    private final DiagRefundRequestRepository refunds;
    private final UserRepository users;
    private final CurrentUserProvider currentUser;
    private final AuditLogService auditLog;

    public DiagCashRegisterService(DiagCashRegisterRepository registers, DiagBillRepository bills,
                                    DiagRefundRequestRepository refunds, UserRepository users, CurrentUserProvider currentUser,
                                    AuditLogService auditLog) {
        this.registers = registers;
        this.bills = bills;
        this.refunds = refunds;
        this.users = users;
        this.currentUser = currentUser;
        this.auditLog = auditLog;
    }

    @Transactional
    public CashRegisterSummary open(BigDecimal openingBalance) {
        UUID userId = currentUser.requireId();
        // Friendly pre-check - ux_diag_cash_registers_one_open_per_user (V19)
        // is the real safety net for a race between two requests.
        if (registers.findByCreatedByAndStatus(userId, "open").isPresent()) {
            throw new BusinessRuleException("REGISTER_ALREADY_OPEN", "You already have an open cash register.");
        }
        // Per user request: "without receiving the previous money the same
        // user can't open the cash again" - block until Billing & Account
        // has received the cash from every register this cashier closed.
        if (registers.existsByCreatedByAndStatusAndReceivedAtIsNull(userId, "closed")) {
            throw new BusinessRuleException("HANDOVER_NOT_RECEIVED",
                    "Your last closed register hasn't been received by Billing & Account yet. Ask them to receive it before you open a new one.");
        }
        DiagCashRegister saved = registers.save(new DiagCashRegister(openingBalance));
        auditLog.record("Diagnostics Billing", "Cash Register Opened",
                DiffBuilder.start().entered("Opening Balance", openingBalance).build());
        return CashRegisterSummary.of(saved);
    }

    @Transactional(readOnly = true)
    public Optional<CashRegisterSummary> activeForCurrentUser() {
        return registers.findByCreatedByAndStatus(currentUser.requireId(), "open").map(CashRegisterSummary::of);
    }

    /** Requires an open register for DiagBillService.create() to book a bill against. */
    @Transactional(readOnly = true)
    public DiagCashRegister requireActiveForCurrentUser() {
        return registers.findByCreatedByAndStatus(currentUser.requireId(), "open")
                .orElseThrow(() -> new BusinessRuleException("REGISTER_NOT_OPEN", "Open your cash register before billing."));
    }

    @Transactional(readOnly = true)
    public CashCountSummary cashCount(UUID registerId) {
        DiagCashRegister register = requireById(registerId);
        BigDecimal collected = bills.sumNetPayableByRegisterId(registerId);
        BigDecimal refunded = refunds.sumApprovedByRegisterId(registerId);
        long billCount = bills.countByRegister_Id(registerId);
        BigDecimal running = register.getOpeningBalance().add(collected).subtract(refunded);
        return new CashCountSummary(registerId, register.getOpeningBalance(), collected, refunded, running, billCount);
    }

    @Transactional
    public CashRegisterSummary close(UUID registerId) {
        DiagCashRegister register = requireById(registerId);
        if (!"open".equals(register.getStatus())) {
            throw new BusinessRuleException("REGISTER_ALREADY_CLOSED", "This register is already closed.");
        }
        BigDecimal collected = bills.sumNetPayableByRegisterId(registerId);
        BigDecimal refunded = refunds.sumApprovedByRegisterId(registerId);
        register.setTotalCollected(collected);
        register.setTotalRefunded(refunded);
        register.setClosingBalance(register.getOpeningBalance().add(collected).subtract(refunded));
        register.setStatus("closed");
        register.setClosedAt(OffsetDateTime.now());
        DiagCashRegister saved = registers.save(register);
        String detail = DiffBuilder.start()
                .entered("Closing Balance", saved.getClosingBalance())
                .entered("Total Collected", saved.getTotalCollected())
                .entered("Total Refunded", saved.getTotalRefunded())
                .build();
        auditLog.record("Diagnostics Billing", "Cash Register Closed", detail);
        return CashRegisterSummary.of(saved);
    }

    /** Backs the Billing & Account "Cash Handovers" queue: every closed Diagnostics register not yet received. */
    @Transactional(readOnly = true)
    public List<CashRegisterSummary> pendingHandovers() {
        return withNames(registers.findAllByStatusAndReceivedAtIsNullOrderByClosedAtAsc("closed"));
    }

    /**
     * Backs the Billing & Account Report: every Diagnostics handover
     * received in a date range (inclusive both ends - "search for 5 days
     * or customize"), optionally filtered to cashier/receiver Names
     * containing the search text (V21 - matches what's actually shown, not
     * the login username).
     */
    @Transactional(readOnly = true)
    public List<CashRegisterSummary> receivedBetween(LocalDate from, LocalDate to, String name) {
        ZoneId zone = ZoneId.systemDefault();
        OffsetDateTime rangeStart = from.atStartOfDay(zone).toOffsetDateTime();
        OffsetDateTime rangeEnd = to.plusDays(1).atStartOfDay(zone).toOffsetDateTime();
        List<CashRegisterSummary> rows = withNames(
                registers.findAllByReceivedAtGreaterThanEqualAndReceivedAtLessThanOrderByReceivedAtAsc(rangeStart, rangeEnd));
        if (name == null || name.isBlank()) return rows;
        String needle = name.trim().toLowerCase();
        return rows.stream()
                .filter(r -> containsIgnoreCase(r.cashierName(), needle) || containsIgnoreCase(r.receivedByName(), needle))
                .toList();
    }

    private static boolean containsIgnoreCase(String value, String needle) {
        return value != null && value.toLowerCase().contains(needle);
    }

    /** Bulk-resolves both the cashier (createdBy) and receiver (receivedBy) Names in one query. */
    private List<CashRegisterSummary> withNames(List<DiagCashRegister> rows) {
        if (rows.isEmpty()) return List.of();
        Set<UUID> userIds = new HashSet<>();
        for (DiagCashRegister r : rows) {
            userIds.add(r.getCreatedBy());
            if (r.getReceivedBy() != null) userIds.add(r.getReceivedBy());
        }
        Map<UUID, String> namesById = users.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, User::getFullName));
        return rows.stream()
                .map(r -> CashRegisterSummary.of(r, namesById.get(r.getCreatedBy()),
                        r.getReceivedBy() != null ? namesById.get(r.getReceivedBy()) : null))
                .toList();
    }

    /** Billing & Account confirms they've physically received this register's cash. */
    @Transactional
    public CashRegisterSummary receive(UUID registerId, BigDecimal receivedAmount, String note) {
        DiagCashRegister register = requireById(registerId);
        if (!"closed".equals(register.getStatus())) {
            throw new BusinessRuleException("REGISTER_NOT_CLOSED", "Only a closed register can be received.");
        }
        if (register.getReceivedAt() != null) {
            throw new BusinessRuleException("ALREADY_RECEIVED", "This handover was already received.");
        }
        register.setReceivedAt(OffsetDateTime.now());
        register.setReceivedAmount(receivedAmount);
        register.setReceivedBy(currentUser.requireId());
        register.setReceivedNote(note);
        DiagCashRegister saved = registers.save(register);
        String detail = DiffBuilder.start()
                .entered("Received Amount", receivedAmount)
                .entered("Note", note)
                .build();
        auditLog.record("Billing & Account", "Handover Received", detail);
        return CashRegisterSummary.of(saved);
    }

    private DiagCashRegister requireById(UUID id) {
        return registers.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cash register not found: " + id));
    }
}
