// File: hms-backend/src/main/java/com/hospital/hms/scheduling/dto/DoctorRequest.java
package com.hospital.hms.scheduling.dto;

import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;

public record DoctorRequest(
        @NotBlank String fullName,
        @NotBlank String departmentId,
        String unit,
        String specialty,
        String designation,
        String degree,
        String institutionName,
        String bmdcRegNo,
        String contactNo,
        /** Comma-separated slot positions blocked from booking, e.g. "6,10,16". */
        String reserveSerials,
        /** Display-only summary text - the real bookable schedule is doctor_availability (Doctor Setup). */
        String visitingTime,
        String availableDays,
        BigDecimal outdoorFee,
        BigDecimal indoorFee,
        String note,
        String photoBase64,
        Integer slotDurationMinutes,
        String status
) {
}
