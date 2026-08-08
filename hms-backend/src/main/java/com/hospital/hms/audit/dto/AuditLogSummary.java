// File: hms-backend/src/main/java/com/hospital/hms/audit/dto/AuditLogSummary.java
package com.hospital.hms.audit.dto;

import com.hospital.hms.audit.entity.AuditLog;

import java.time.OffsetDateTime;
import java.util.UUID;

public record AuditLogSummary(
        UUID id,
        OffsetDateTime occurredAt,
        String module,
        String action,
        UUID performedBy,
        String performedByName,
        String logDetail,
        UUID patientId,
        String patientNumber,
        Long opdBillNo,
        Long diagId
) {
    public static AuditLogSummary of(AuditLog a, String performedByName) {
        return new AuditLogSummary(
                a.getId(), a.getOccurredAt(), a.getModule(), a.getAction(),
                a.getPerformedBy(), performedByName, a.getLogDetail(),
                a.getPatientId(), a.getPatientNumber(), a.getOpdBillNo(), a.getDiagId());
    }
}
