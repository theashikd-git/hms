// File: hms-backend/src/main/java/com/hospital/hms/scheduling/dto/DoctorSummary.java
package com.hospital.hms.scheduling.dto;

import com.hospital.hms.scheduling.entity.Doctor;

import java.math.BigDecimal;
import java.util.UUID;

public record DoctorSummary(
        UUID id,
        Long doctorNumber,
        String fullName,
        String departmentId,
        String departmentName,
        String unit,
        String specialtyName,
        String designation,
        String degree,
        String institutionName,
        String bmdcRegNo,
        String contactNo,
        String reserveSerials,
        String visitingTime,
        String availableDays,
        BigDecimal outdoorFee,
        BigDecimal indoorFee,
        String note,
        String photoBase64,
        String status,
        int slotDurationMinutes
) {
    public static DoctorSummary of(Doctor d) {
        return new DoctorSummary(
                d.getId(),
                d.getDoctorNumber(),
                d.getEmployee().getFullName(),
                d.getEmployee().getDepartment() != null ? d.getEmployee().getDepartment().getId().toString() : null,
                d.getEmployee().getDepartment() != null ? d.getEmployee().getDepartment().getName() : null,
                d.getUnit(),
                d.getSpecialty() != null ? d.getSpecialty().getName() : null,
                d.getDesignation(),
                d.getDegree(),
                d.getInstitutionName(),
                d.getBmdcRegNo(),
                d.getContactNo(),
                d.getReserveSerials(),
                d.getVisitingTime(),
                d.getAvailableDays(),
                d.getOutdoorFee(),
                d.getIndoorFee(),
                d.getNote(),
                d.getPhotoBase64(),
                d.getStatus(),
                d.getSlotDurationMinutes()
        );
    }
}
