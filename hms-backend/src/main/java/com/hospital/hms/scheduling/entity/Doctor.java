// File: hms-backend/src/main/java/com/hospital/hms/scheduling/entity/Doctor.java
package com.hospital.hms.scheduling.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import com.hospital.hms.workforce.entity.Employee;
import jakarta.persistence.*;

import java.math.BigDecimal;

@Entity
@Table(schema = "scheduling", name = "doctors")
public class Doctor extends AuditableEntity {

    // Plain sequential id (1, 2, 3...) shown in the UI instead of the
    // internal UUID - assigned once at creation via DoctorNumberGenerator.
    @Column(name = "doctor_number", nullable = false, unique = true)
    private Long doctorNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id")
    private Employee employee;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "specialty_id")
    private Specialty specialty;

    private String degree;

    @Column(name = "institution_name")
    private String institutionName;

    @Column(name = "bmdc_reg_no")
    private String bmdcRegNo;

    @Column(name = "contact_no")
    private String contactNo;

    // Comma-separated slot positions (e.g. "6,10,16") blocked from staff/
    // online booking - see AppointmentService.reservedPositions().
    @Column(name = "reserve_serials")
    private String reserveSerials;

    private String unit;

    @Column(name = "visiting_time")
    private String visitingTime;

    @Column(name = "available_days")
    private String availableDays;

    private String designation;

    @Column(name = "outdoor_fee", nullable = false)
    private BigDecimal outdoorFee = BigDecimal.ZERO;

    @Column(name = "indoor_fee", nullable = false)
    private BigDecimal indoorFee = BigDecimal.ZERO;

    private String note;

    @Column(name = "photo_base64")
    private String photoBase64;

    @Column(nullable = false)
    private String status = "active";

    @Column(name = "slot_duration_minutes", nullable = false)
    private int slotDurationMinutes = 30;

    protected Doctor() { }

    public Doctor(Employee employee) {
        this.employee = employee;
    }

    public Long getDoctorNumber() { return doctorNumber; }
    public void setDoctorNumber(Long doctorNumber) { this.doctorNumber = doctorNumber; }
    public Employee getEmployee() { return employee; }
    public Specialty getSpecialty() { return specialty; }
    public void setSpecialty(Specialty specialty) { this.specialty = specialty; }
    public String getDegree() { return degree; }
    public void setDegree(String degree) { this.degree = degree; }
    public String getInstitutionName() { return institutionName; }
    public void setInstitutionName(String institutionName) { this.institutionName = institutionName; }
    public String getBmdcRegNo() { return bmdcRegNo; }
    public void setBmdcRegNo(String bmdcRegNo) { this.bmdcRegNo = bmdcRegNo; }
    public String getContactNo() { return contactNo; }
    public void setContactNo(String contactNo) { this.contactNo = contactNo; }
    public String getReserveSerials() { return reserveSerials; }
    public void setReserveSerials(String reserveSerials) { this.reserveSerials = reserveSerials; }
    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }
    public String getVisitingTime() { return visitingTime; }
    public void setVisitingTime(String visitingTime) { this.visitingTime = visitingTime; }
    public String getAvailableDays() { return availableDays; }
    public void setAvailableDays(String availableDays) { this.availableDays = availableDays; }
    public String getDesignation() { return designation; }
    public void setDesignation(String designation) { this.designation = designation; }
    public BigDecimal getOutdoorFee() { return outdoorFee; }
    public void setOutdoorFee(BigDecimal outdoorFee) { this.outdoorFee = outdoorFee; }
    public BigDecimal getIndoorFee() { return indoorFee; }
    public void setIndoorFee(BigDecimal indoorFee) { this.indoorFee = indoorFee; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public String getPhotoBase64() { return photoBase64; }
    public void setPhotoBase64(String photoBase64) { this.photoBase64 = photoBase64; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getSlotDurationMinutes() { return slotDurationMinutes; }
    public void setSlotDurationMinutes(int slotDurationMinutes) { this.slotDurationMinutes = slotDurationMinutes; }
}
