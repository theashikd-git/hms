// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/service/DiagBillService.java
package com.hospital.hms.diagnostics.service;

import com.hospital.hms.audit.service.AuditLogService;
import com.hospital.hms.audit.util.DiffBuilder;
import com.hospital.hms.diagnostics.dto.*;
import com.hospital.hms.diagnostics.entity.DiagCashRegister;
import com.hospital.hms.diagnostics.entity.DiagBill;
import com.hospital.hms.diagnostics.entity.DiagBillItem;
import com.hospital.hms.diagnostics.entity.DiagnosticTest;
import com.hospital.hms.diagnostics.repository.DiagBillItemRepository;
import com.hospital.hms.diagnostics.repository.DiagBillRepository;
import com.hospital.hms.patient.entity.Patient;
import com.hospital.hms.patient.repository.PatientRepository;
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
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Diagnostics Billing's "Patient Info" screen backend - structural mirror of
 * billing.OpdBillService, minus marketer handling, and with test lines
 * resolved from the admin-managed DiagnosticTest catalog instead of a
 * freeform/doctor-priced line.
 */
@Service
public class DiagBillService {

    private final DiagBillRepository bills;
    private final DiagBillItemRepository billItems;
    private final PatientRepository patients;
    private final DiagnosticTestService testService;
    private final DiagCashRegisterService cashRegisterService;
    private final DiagBillNumberGenerator numberGenerator;
    private final CurrentUserProvider currentUser;
    private final UserRepository users;
    private final AuditLogService auditLog;

    public DiagBillService(DiagBillRepository bills, DiagBillItemRepository billItems, PatientRepository patients,
                            DiagnosticTestService testService, DiagCashRegisterService cashRegisterService,
                            DiagBillNumberGenerator numberGenerator, CurrentUserProvider currentUser, UserRepository users,
                            AuditLogService auditLog) {
        this.bills = bills;
        this.billItems = billItems;
        this.patients = patients;
        this.testService = testService;
        this.cashRegisterService = cashRegisterService;
        this.numberGenerator = numberGenerator;
        this.currentUser = currentUser;
        this.users = users;
        this.auditLog = auditLog;
    }

    @Transactional
    public DiagBillSummary create(DiagBillRequest req) {
        DiagCashRegister register = cashRegisterService.requireActiveForCurrentUser();

        Patient patient = patients.findByIdAndActiveTrue(UUID.fromString(req.patientId()))
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found: " + req.patientId()));

        DiagBill bill = new DiagBill(patient.getId(), register);
        bill.setDiagId(numberGenerator.generate());

        BigDecimal subTotal = BigDecimal.ZERO;
        List<DiagBillItem> items = new ArrayList<>();
        for (DiagBillItemRequest itemReq : req.items()) {
            DiagnosticTest test = testService.requireById(UUID.fromString(itemReq.testId()));
            DiagBillItem item = new DiagBillItem(bill, test, itemReq.description(), itemReq.unitPrice(), itemReq.quantity());
            items.add(item);
            subTotal = subTotal.add(item.getLineTotal());
        }

        if (req.discount().compareTo(subTotal) > 0) {
            throw new BusinessRuleException("DISCOUNT_TOO_HIGH", "Discount can't exceed the sub total.");
        }
        BigDecimal netPayable = subTotal.subtract(req.discount());
        if (req.cashReceived().compareTo(netPayable) < 0) {
            throw new BusinessRuleException("INSUFFICIENT_PAYMENT", "Cash received is less than the net payable amount.");
        }

        bill.setSubTotal(subTotal);
        bill.setDiscount(req.discount());
        bill.setNetPayable(netPayable);
        bill.setPaymentMethod(req.paymentMethod());
        bill.setCashReceived(req.cashReceived());
        bill.setChangeAmount(req.cashReceived().subtract(netPayable));

        DiagBill saved = bills.save(bill);
        billItems.saveAll(items);

        DiffBuilder detail = DiffBuilder.start()
                .entered("Patient", patient.getFullName())
                .entered("Items", items.stream().map(DiagBillItem::getDescription).collect(java.util.stream.Collectors.joining(", ")))
                .entered("Net Payable", netPayable)
                .entered("Payment Method", req.paymentMethod());
        auditLog.recordForDiagBill("Diagnostics Billing", "Diagnostics Bill Created", detail.build(),
                patient.getId(), patient.getPatientNumber(), saved.getDiagId());

        return toSummary(saved, items, patient);
    }

    @Transactional(readOnly = true)
    public DiagBillSummary getByDiagId(Long diagId) {
        DiagBill bill = bills.findByDiagId(diagId)
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + diagId));
        List<DiagBillItem> items = billItems.findAllByBill_Id(bill.getId());
        Patient patient = patients.findByIdAndActiveTrue(bill.getPatientId()).orElse(null);
        return toSummary(bill, items, patient);
    }

    /**
     * Backs the Diagnostics Daily Summary screen: every bill this cashier
     * confirmed on a given day, one row per bill - DIAG ID, patient name,
     * amount, test(s) billed, and Paid/Refunded status.
     */
    @Transactional(readOnly = true)
    public List<DiagDailySummary> dailySummary(LocalDate date) {
        ZoneId zone = ZoneId.systemDefault();
        OffsetDateTime dayStart = date.atStartOfDay(zone).toOffsetDateTime();
        OffsetDateTime dayEnd = date.plusDays(1).atStartOfDay(zone).toOffsetDateTime();
        List<DiagBill> dayBills = bills.findAllByCreatedByAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
                currentUser.requireId(), dayStart, dayEnd);
        if (dayBills.isEmpty()) return List.of();

        List<UUID> billIds = dayBills.stream().map(DiagBill::getId).toList();
        List<DiagBillItem> allItems = billItems.findAllByBillIdInFetchTest(billIds);
        Map<UUID, List<DiagBillItem>> itemsByBill = allItems.stream()
                .collect(Collectors.groupingBy(i -> i.getBill().getId()));

        Map<UUID, Patient> patientsById = patients.findAllById(dayBills.stream().map(DiagBill::getPatientId).toList())
                .stream().collect(Collectors.toMap(Patient::getId, p -> p));

        return dayBills.stream()
                .sorted(Comparator.comparing(DiagBill::getCreatedAt))
                .map(b -> {
                    String testNames = itemsByBill.getOrDefault(b.getId(), List.of()).stream()
                            .map(i -> i.getTest().getName())
                            .distinct()
                            .collect(Collectors.joining(", "));
                    Patient patient = patientsById.get(b.getPatientId());
                    return new DiagDailySummary(
                            b.getDiagId(), patient != null ? patient.getFullName() : "", b.getNetPayable(),
                            testNames, b.getStatus());
                })
                .toList();
    }

    private DiagBillSummary toSummary(DiagBill b, List<DiagBillItem> items, Patient patient) {
        String billedByName = b.getCreatedBy() != null
                ? users.findById(b.getCreatedBy()).map(User::getFullName).orElse(null)
                : null;
        return new DiagBillSummary(
                b.getId(), b.getDiagId(), b.getPatientId(),
                patient != null ? patient.getPatientNumber() : null,
                patient != null ? patient.getFullName() : "(patient no longer active)",
                b.getRegister().getId(),
                b.getSubTotal(), b.getDiscount(), b.getNetPayable(),
                b.getPaymentMethod(), b.getCashReceived(), b.getChangeAmount(),
                b.getStatus(), b.getCreatedAt(),
                items.stream().map(DiagBillItemSummary::of).toList(),
                billedByName
        );
    }
}
