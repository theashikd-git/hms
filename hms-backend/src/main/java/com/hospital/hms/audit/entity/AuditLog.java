// File: hms-backend/src/main/java/com/hospital/hms/audit/entity/AuditLog.java
package com.hospital.hms.audit.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * One row per create/edit/void action across every module - the System
 * Activity Log, per explicit user request: "record all the things, like
 * anything they change it will recorded". Maps onto audit.audit_logs, a
 * table already laid out in V2 as part of the reference schema but never
 * written to by any Java code until now (see V22, which added the columns
 * this needs: log_detail, patient_id/patient_number, opd_bill_no, diag_id).
 * Append-only - no setters, no update path.
 */
@Entity
@Table(name = "audit_logs", schema = "audit")
public class AuditLog {

    @Id
    @GeneratedValue
    private UUID id;

    /** Maps the pre-existing created_at column - when this action happened. */
    @Column(name = "created_at", nullable = false)
    private OffsetDateTime occurredAt = OffsetDateTime.now();

    private String module;
    private String action;

    /** Maps the pre-existing user_id column - who performed the action. */
    @Column(name = "user_id")
    private UUID performedBy;

    @Column(name = "log_detail")
    private String logDetail;

    @Column(name = "patient_id")
    private UUID patientId;

    /** HID - denormalized since it never changes once assigned (see the HID master-identity pattern). */
    @Column(name = "patient_number")
    private String patientNumber;

    @Column(name = "opd_bill_no")
    private Long opdBillNo;

    @Column(name = "diag_id")
    private Long diagId;

    protected AuditLog() {
    }

    public AuditLog(String module, String action, UUID performedBy, String logDetail,
                     UUID patientId, String patientNumber, Long opdBillNo, Long diagId) {
        this.module = module;
        this.action = action;
        this.performedBy = performedBy;
        this.logDetail = logDetail;
        this.patientId = patientId;
        this.patientNumber = patientNumber;
        this.opdBillNo = opdBillNo;
        this.diagId = diagId;
    }

    public UUID getId() {
        return id;
    }

    public OffsetDateTime getOccurredAt() {
        return occurredAt;
    }

    public String getModule() {
        return module;
    }

    public String getAction() {
        return action;
    }

    public UUID getPerformedBy() {
        return performedBy;
    }

    public String getLogDetail() {
        return logDetail;
    }

    public UUID getPatientId() {
        return patientId;
    }

    public String getPatientNumber() {
        return patientNumber;
    }

    public Long getOpdBillNo() {
        return opdBillNo;
    }

    public Long getDiagId() {
        return diagId;
    }
}
