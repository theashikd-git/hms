// File: hms-backend/src/main/java/com/hospital/hms/scheduling/dto/DoctorScheduleSummary.java
package com.hospital.hms.scheduling.dto;

import java.util.UUID;

/** One row of the Schedule Summary report. */
public record DoctorScheduleSummary(
        UUID doctorId,
        String doctorName,
        int totalSlots,
        int booked,
        int reserved,
        int available
) {
}
