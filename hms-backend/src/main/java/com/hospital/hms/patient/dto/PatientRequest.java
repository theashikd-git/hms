// File: hms-backend/src/main/java/com/hospital/hms/patient/dto/PatientRequest.java
package com.hospital.hms.patient.dto;

import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;

/**
 * Shared by register (POST) and update (PUT), and now also by the quick
 * "book + create patient" path in the Appointment Booking modal, which only
 * collects fullName/fatherSpouseName/mobile - postOffice and the contact
 * person fields used to be required here, but that made it impossible to
 * create a patient from that lighter form. They're still nullable at the DB
 * level (V3/V9), so this is a pure application-layer relaxation; the full
 * Registration screen still enforces them itself (RegistrationPage's own
 * client-side check) since a walk-in registered there should have them.
 */
public record PatientRequest(
        @NotBlank String fullName,
        LocalDate dateOfBirth,
        String gender,
        Integer ageYears,
        Integer ageMonths,
        Integer ageDays,
        @NotBlank String fatherSpouseName,
        String motherName,
        String religion,
        @NotBlank String mobile,
        String email,
        String address,
        String referredBy,
        String maritalStatus,
        String nationalId,
        String occupation,
        String bloodGroup,
        String cardType,
        LocalDate cardIssueDate,
        String cardStatus,
        String photoBase64,
        String houseNo,
        String roadNo,
        String area,
        String postOffice,
        String policeStation,
        String upazila,
        String district,
        String country,
        String contactPersonName,
        String contactPersonRelation,
        String contactPersonAddress,
        String contactPersonPhone,
        String appointmentId
) { }