// File: hms-backend/src/main/java/com/hospital/hms/patient/dto/PatientDetail.java
package com.hospital.hms.patient.dto;

import com.hospital.hms.patient.entity.Patient;

import java.time.LocalDate;
import java.util.UUID;

/** Full detail shape - used both to view a patient and to prefill the Registration form for editing. */
public record PatientDetail(
        UUID id,
        String patientNumber,
        String fullName,
        LocalDate dateOfBirth,
        String gender,
        Integer ageYears,
        Integer ageMonths,
        Integer ageDays,
        String fatherSpouseName,
        String motherName,
        String religion,
        String mobile,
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
        UUID appointmentId
) {
    public static PatientDetail of(Patient p) {
        return new PatientDetail(
                p.getId(), p.getPatientNumber(), p.getFullName(), p.getDateOfBirth(), p.getGender(),
                p.getAgeYears(), p.getAgeMonths(), p.getAgeDays(), p.getFatherSpouseName(), p.getMotherName(),
                p.getReligion(), p.getMobile(), p.getEmail(), p.getAddress(), p.getReferredBy(),
                p.getMaritalStatus(), p.getNationalId(), p.getOccupation(),
                p.getBloodGroup(), p.getCardType(), p.getCardIssueDate(), p.getCardStatus(), p.getPhotoBase64(),
                p.getHouseNo(), p.getRoadNo(), p.getArea(), p.getPostOffice(), p.getPoliceStation(),
                p.getUpazila(), p.getDistrict(), p.getCountry(), p.getContactPersonName(),
                p.getContactPersonRelation(), p.getContactPersonAddress(), p.getContactPersonPhone(),
                p.getAppointmentId());
    }
}