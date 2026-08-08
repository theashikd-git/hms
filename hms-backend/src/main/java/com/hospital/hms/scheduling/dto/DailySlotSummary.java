// File: hms-backend/src/main/java/com/hospital/hms/scheduling/dto/DailySlotSummary.java
package com.hospital.hms.scheduling.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * One row of the Daily Summary sheet / Appointment booking slot grid - every
 * generated slot for the day, whether booked or empty. appointmentId is null
 * for an empty (bookable) slot.
 */
public record DailySlotSummary(
        /** Null for an empty (unbooked) slot - only assigned once an appointment is actually booked. */
        Long appId,
        OffsetDateTime slotStart,
        OffsetDateTime slotEnd,
        UUID appointmentId,
        String patientNumber,
        String patientName,
        String patientContact,
        String status,
        Boolean confirmed,
        /** True when this empty slot's position is in the doctor's reserve_serials list - blocked from booking. */
        boolean reserved
) {
}
