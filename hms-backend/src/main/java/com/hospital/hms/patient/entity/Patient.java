// File: hms-backend/src/main/java/com/hospital/hms/patient/entity/Patient.java
package com.hospital.hms.patient.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(schema = "patient", name = "patients")
public class Patient extends AuditableEntity {

    @Column(name = "patient_number", nullable = false, unique = true)
    private String patientNumber;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    private String gender; // "Sex" in the UI

    @Column(name = "blood_group")
    private String bloodGroup;

    private String mobile; // "Contact No" (patient's own) in the UI

    private String email;

    // Single free-text address - distinct from the structured house/road/
    // area/... breakdown below; used by the quick appointment-booking flow.
    private String address;

    @Column(name = "referred_by")
    private String referredBy;

    @Column(name = "national_id")
    private String nationalId;

    // Reused as "Contact Person" name/phone from the registration form.
    @Column(name = "emergency_contact_name")
    private String contactPersonName;

    @Column(name = "emergency_contact_phone")
    private String contactPersonPhone;

    @Column(name = "contact_person_relation")
    private String contactPersonRelation;

    @Column(name = "contact_person_address")
    private String contactPersonAddress;

    private String religion;

    @Column(name = "marital_status")
    private String maritalStatus;

    private String occupation;

    @Column(name = "father_spouse_name")
    private String fatherSpouseName;

    @Column(name = "mother_name")
    private String motherName;

    @Column(name = "card_type", nullable = false)
    private String cardType = "regular";

    @Column(name = "card_issue_date", nullable = false)
    private LocalDate cardIssueDate = LocalDate.now();

    @Column(name = "card_status", nullable = false)
    private String cardStatus = "not_issued";

    @Column(name = "photo_base64")
    private String photoBase64;

    @Column(name = "age_years")
    private Integer ageYears;

    @Column(name = "age_months")
    private Integer ageMonths;

    @Column(name = "age_days")
    private Integer ageDays;

    @Column(name = "house_no")
    private String houseNo;

    @Column(name = "road_no")
    private String roadNo;

    private String area;

    @Column(name = "post_office")
    private String postOffice;

    @Column(name = "police_station")
    private String policeStation;

    private String upazila;

    private String district;

    @Column(nullable = false)
    private String country = "Bangladesh";

    @Column(name = "appointment_id")
    private UUID appointmentId;

    @Column(name = "is_unknown", nullable = false)
    private boolean unknown = false;

    @Column(nullable = false)
    private boolean deceased = false;

    @Column(name = "merged_into_id")
    private UUID mergedIntoId;

    protected Patient() { }

    public Patient(String patientNumber, String fullName) {
        this.patientNumber = patientNumber;
        this.fullName = fullName;
    }

    public String getPatientNumber() { return patientNumber; }
    public String getFullName() { return fullName; }
    public void setFullName(String v) { this.fullName = v; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate v) { this.dateOfBirth = v; }
    public String getGender() { return gender; }
    public void setGender(String v) { this.gender = v; }
    public String getBloodGroup() { return bloodGroup; }
    public void setBloodGroup(String v) { this.bloodGroup = v; }
    public String getMobile() { return mobile; }
    public void setMobile(String v) { this.mobile = v; }
    public String getEmail() { return email; }
    public void setEmail(String v) { this.email = v; }
    public String getAddress() { return address; }
    public void setAddress(String v) { this.address = v; }
    public String getReferredBy() { return referredBy; }
    public void setReferredBy(String v) { this.referredBy = v; }
    public String getNationalId() { return nationalId; }
    public void setNationalId(String v) { this.nationalId = v; }
    public String getContactPersonName() { return contactPersonName; }
    public void setContactPersonName(String v) { this.contactPersonName = v; }
    public String getContactPersonPhone() { return contactPersonPhone; }
    public void setContactPersonPhone(String v) { this.contactPersonPhone = v; }
    public String getContactPersonRelation() { return contactPersonRelation; }
    public void setContactPersonRelation(String v) { this.contactPersonRelation = v; }
    public String getContactPersonAddress() { return contactPersonAddress; }
    public void setContactPersonAddress(String v) { this.contactPersonAddress = v; }
    public String getReligion() { return religion; }
    public void setReligion(String v) { this.religion = v; }
    public String getMaritalStatus() { return maritalStatus; }
    public void setMaritalStatus(String v) { this.maritalStatus = v; }
    public String getOccupation() { return occupation; }
    public void setOccupation(String v) { this.occupation = v; }
    public String getFatherSpouseName() { return fatherSpouseName; }
    public void setFatherSpouseName(String v) { this.fatherSpouseName = v; }
    public String getMotherName() { return motherName; }
    public void setMotherName(String v) { this.motherName = v; }
    public String getCardType() { return cardType; }
    public void setCardType(String v) { this.cardType = v; }
    public LocalDate getCardIssueDate() { return cardIssueDate; }
    public void setCardIssueDate(LocalDate v) { this.cardIssueDate = v; }
    public String getCardStatus() { return cardStatus; }
    public void setCardStatus(String v) { this.cardStatus = v; }
    public String getPhotoBase64() { return photoBase64; }
    public void setPhotoBase64(String v) { this.photoBase64 = v; }
    public Integer getAgeYears() { return ageYears; }
    public void setAgeYears(Integer v) { this.ageYears = v; }
    public Integer getAgeMonths() { return ageMonths; }
    public void setAgeMonths(Integer v) { this.ageMonths = v; }
    public Integer getAgeDays() { return ageDays; }
    public void setAgeDays(Integer v) { this.ageDays = v; }
    public String getHouseNo() { return houseNo; }
    public void setHouseNo(String v) { this.houseNo = v; }
    public String getRoadNo() { return roadNo; }
    public void setRoadNo(String v) { this.roadNo = v; }
    public String getArea() { return area; }
    public void setArea(String v) { this.area = v; }
    public String getPostOffice() { return postOffice; }
    public void setPostOffice(String v) { this.postOffice = v; }
    public String getPoliceStation() { return policeStation; }
    public void setPoliceStation(String v) { this.policeStation = v; }
    public String getUpazila() { return upazila; }
    public void setUpazila(String v) { this.upazila = v; }
    public String getDistrict() { return district; }
    public void setDistrict(String v) { this.district = v; }
    public String getCountry() { return country; }
    public void setCountry(String v) { this.country = v; }
    public UUID getAppointmentId() { return appointmentId; }
    public void setAppointmentId(UUID v) { this.appointmentId = v; }
    public boolean isUnknown() { return unknown; }
    public boolean isDeceased() { return deceased; }
    public UUID getMergedIntoId() { return mergedIntoId; }
}