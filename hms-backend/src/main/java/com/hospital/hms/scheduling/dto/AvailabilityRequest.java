// File: hms-backend/src/main/java/com/hospital/hms/scheduling/dto/AvailabilityRequest.java
package com.hospital.hms.scheduling.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalTime;

/**
 * dayOfWeek is ignored when applyToAllDaysExceptFriday is true - the "All
 * Days Except Friday" checkbox on Doctor Setup bulk-creates the same
 * start/end/slotRange window for every day except Friday in one request.
 */
public record AvailabilityRequest(
        @NotBlank String doctorId,
        Integer dayOfWeek,
        @NotNull LocalTime startTime,
        @NotNull LocalTime endTime,
        @NotNull Integer slotRangeMinutes,
        boolean applyToAllDaysExceptFriday
) {
}
