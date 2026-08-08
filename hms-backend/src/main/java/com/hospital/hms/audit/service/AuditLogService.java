// File: hms-backend/src/main/java/com/hospital/hms/audit/service/AuditLogService.java
package com.hospital.hms.audit.service;

import com.hospital.hms.audit.dto.AuditLogSummary;
import com.hospital.hms.audit.entity.AuditLog;
import com.hospital.hms.audit.repository.AuditLogRepository;
import com.hospital.hms.identity.entity.User;
import com.hospital.hms.identity.repository.UserRepository;
import com.hospital.hms.shared.security.CurrentUserProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Central write/read point for the System Activity Log, injected into every
 * module's service that creates, edits, or voids something - per explicit
 * user request: "make a activity log for record all the things, like
 * anythings they change it will recorded". Every module funnels through
 * record(); recordForPatient/OpdBill/DiagBill are convenience overloads so
 * call sites don't have to pass four nulls every time.
 */
@Service
public class AuditLogService {

    private final AuditLogRepository logs;
    private final UserRepository users;
    private final CurrentUserProvider currentUser;

    public AuditLogService(AuditLogRepository logs, UserRepository users, CurrentUserProvider currentUser) {
        this.logs = logs;
        this.users = users;
        this.currentUser = currentUser;
    }

    @Transactional
    public void record(String module, String action, String logDetail,
                        UUID patientId, String patientNumber, Long opdBillNo, Long diagId) {
        logs.save(new AuditLog(module, action, currentUserIdOrNull(), logDetail,
                patientId, patientNumber, opdBillNo, diagId));
    }

    public void record(String module, String action, String logDetail) {
        record(module, action, logDetail, null, null, null, null);
    }

    public void recordForPatient(String module, String action, String logDetail, UUID patientId, String patientNumber) {
        record(module, action, logDetail, patientId, patientNumber, null, null);
    }

    public void recordForOpdBill(String module, String action, String logDetail,
                                  UUID patientId, String patientNumber, Long opdBillNo) {
        record(module, action, logDetail, patientId, patientNumber, opdBillNo, null);
    }

    public void recordForDiagBill(String module, String action, String logDetail,
                                   UUID patientId, String patientNumber, Long diagId) {
        record(module, action, logDetail, patientId, patientNumber, null, diagId);
    }

    private UUID currentUserIdOrNull() {
        try {
            return currentUser.requireId();
        } catch (IllegalStateException e) {
            return null;
        }
    }

    /**
     * Backs the Activity Log search screen - From/To date required, HID/OPD
     * ID/DIAG ID/Name all optional. Name matches against the resolved
     * performer Name (not stored on the row, so a later name change is
     * still reflected) - same bulk-resolve-then-filter pattern as
     * CashRegisterService.receivedBetween.
     */
    @Transactional(readOnly = true)
    public List<AuditLogSummary> search(LocalDate from, LocalDate to, String hid, Long opdId, Long diagId, String name) {
        ZoneId zone = ZoneId.systemDefault();
        OffsetDateTime rangeStart = from.atStartOfDay(zone).toOffsetDateTime();
        OffsetDateTime rangeEnd = to.plusDays(1).atStartOfDay(zone).toOffsetDateTime();
        String patientNumber = (hid == null || hid.isBlank()) ? null : hid.trim();

        List<AuditLog> rows = logs.search(rangeStart, rangeEnd, patientNumber, opdId, diagId);

        Set<UUID> userIds = rows.stream()
                .map(AuditLog::getPerformedBy)
                .filter(Objects::nonNull)
                .collect(Collectors.toCollection(HashSet::new));
        Map<UUID, String> namesById = userIds.isEmpty() ? Map.of() :
                users.findAllById(userIds).stream().collect(Collectors.toMap(User::getId, User::getFullName));

        List<AuditLogSummary> summaries = rows.stream()
                .map(a -> AuditLogSummary.of(a, a.getPerformedBy() != null ? namesById.get(a.getPerformedBy()) : null))
                .toList();

        if (name == null || name.isBlank()) return summaries;
        String needle = name.trim().toLowerCase();
        return summaries.stream()
                .filter(s -> s.performedByName() != null && s.performedByName().toLowerCase().contains(needle))
                .toList();
    }
}
