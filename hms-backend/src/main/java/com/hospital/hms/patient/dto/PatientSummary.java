// File: hms-backend/src/main/java/com/hospital/hms/patient/dto/PatientSummary.java
package com.hospital.hms.patient.dto;

import com.hospital.hms.patient.entity.Patient;

import java.time.LocalDate;
import java.util.UUID;

/** Row shape for the Search Patient results table. */
public record PatientSummary(
        UUID id,
        String patientNumber,
        String fullName,
        String gender,
        String religion,
        String mobile,
        LocalDate dateOfBirth
) {
    public static PatientSummary of(Patient p) {
        return new PatientSummary(p.getId(), p.getPatientNumber(), p.getFullName(),
                p.getGender(), p.getReligion(), p.getMobile(), p.getDateOfBirth());
    }
}