// File: hms-backend/src/main/java/com/hospital/hms/scheduling/dto/AvailabilityUpdateRequest.java
package com.hospital.hms.scheduling.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalTime;

/** Editing a schedule row - the doctor it belongs to isn't changeable, only when/how long. */
public record AvailabilityUpdateRequest(
        @NotNull Integer dayOfWeek,
        @NotNull LocalTime startTime,
        @NotNull LocalTime endTime,
        @NotNull Integer slotRangeMinutes
) {
}
