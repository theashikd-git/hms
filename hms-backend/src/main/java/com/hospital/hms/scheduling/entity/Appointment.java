// File: hms-backend/src/main/java/com/hospital/hms/scheduling/entity/Appointment.java
package com.hospital.hms.scheduling.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(schema = "scheduling", name = "appointments")
public class Appointment extends AuditableEntity {

    // Plain UUID rather than a JPA relationship: patient.patients is a
    // different bounded context (its own schema/module), same style as
    // Patient.appointmentId pointing back the other way (V9).
    // Plain globally-unique auto-increment integer (1, 2, 3...) - see V15.
    // Assigned once at booking time via AppointmentNumberGenerator. Shown on
    // the card as "App.Id", used for the booking modal's Appointment ID
    // lookup, and printed on the slip. Replaces the old letter-prefixed
    // serialNo scheme (removed entirely, not just renamed).
    @Column(name = "app_id")
    private Long appId;

    // Plain UUID rather than a JPA relationship: patient.patients is a
    // different bounded context (its own schema/module), same style as
    // Patient.appointmentId pointing back the other way (V9).
    @Column(name = "patient_id", nullable = false)
    private UUID patientId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "doctor_id")
    private Doctor doctor;

    @Column(name = "slot_start", nullable = false)
    private OffsetDateTime slotStart;

    @Column(name = "slot_end", nullable = false)
    private OffsetDateTime slotEnd;

    @Column(nullable = false)
    private String status = "booked";

    @Column(nullable = false)
    private String source = "booked";

    @Column(name = "token_no")
    private Integer tokenNo;

    @Column(nullable = false)
    private boolean confirmed = false;

    // Deprecated - superseded by appId (V15). Left mapped only so existing
    // historical rows remain readable; no longer written.
    @Column(name = "serial_no")
    private String serialNo;

    @Column(name = "parent_appointment_id")
    private UUID parentAppointmentId;

    protected Appointment() { }

    public Appointment(UUID patientId, Doctor doctor, OffsetDateTime slotStart, OffsetDateTime slotEnd) {
        this.patientId = patientId;
        this.doctor = doctor;
        this.slotStart = slotStart;
        this.slotEnd = slotEnd;
    }

    public Long getAppId() { return appId; }
    public void setAppId(Long appId) { this.appId = appId; }
    public UUID getPatientId() { return patientId; }
    public Doctor getDoctor() { return doctor; }
    public OffsetDateTime getSlotStart() { return slotStart; }
    public OffsetDateTime getSlotEnd() { return slotEnd; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public Integer getTokenNo() { return tokenNo; }
    public void setTokenNo(Integer tokenNo) { this.tokenNo = tokenNo; }
    public boolean isConfirmed() { return confirmed; }
    public void setConfirmed(boolean confirmed) { this.confirmed = confirmed; }
    public String getSerialNo() { return serialNo; }
    public void setSerialNo(String serialNo) { this.serialNo = serialNo; }
    public UUID getParentAppointmentId() { return parentAppointmentId; }
}
