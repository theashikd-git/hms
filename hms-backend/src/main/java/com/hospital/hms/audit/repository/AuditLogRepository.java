// File: hms-backend/src/main/java/com/hospital/hms/audit/repository/AuditLogRepository.java
package com.hospital.hms.audit.repository;

import com.hospital.hms.audit.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, java.util.UUID> {

    /**
     * Backs the Activity Log search screen: date range is always applied,
     * HID/OPD ID/DIAG ID are optional (each condition is skipped when its
     * param is null) - Username/Name filtering happens afterwards in
     * AuditLogService, in-memory, once performedBy is resolved to a Name
     * (same pattern as CashRegisterService.receivedBetween).
     */
    @Query("SELECT a FROM AuditLog a WHERE a.occurredAt >= :from AND a.occurredAt < :to "
            + "AND (:patientNumber IS NULL OR a.patientNumber = :patientNumber) "
            + "AND (:opdBillNo IS NULL OR a.opdBillNo = :opdBillNo) "
            + "AND (:diagId IS NULL OR a.diagId = :diagId) "
            + "ORDER BY a.occurredAt DESC")
    List<AuditLog> search(
            @Param("from") OffsetDateTime from,
            @Param("to") OffsetDateTime to,
            @Param("patientNumber") String patientNumber,
            @Param("opdBillNo") Long opdBillNo,
            @Param("diagId") Long diagId
    );
}
