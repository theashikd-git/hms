// File: hms-backend/src/main/java/com/hospital/hms/scheduling/dto/AppointmentSummary.java
package com.hospital.hms.scheduling.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record AppointmentSummary(
        UUID id,
        UUID patientId,
        String patientName,
        String patientNumber,
        String patientMobile,
        UUID doctorId,
        String doctorName,
        OffsetDateTime slotStart,
        OffsetDateTime slotEnd,
        String status,
        Integer tokenNo,
        boolean confirmed,
        Long appId
) {
}
