// File: hms-backend/src/main/java/com/hospital/hms/scheduling/dto/AvailabilitySummary.java
package com.hospital.hms.scheduling.dto;

import com.hospital.hms.scheduling.entity.DoctorAvailability;

import java.time.LocalTime;
import java.util.UUID;

// Component named "active" (not "isActive") to sidestep any ambiguity in how
// Jackson maps record accessors that look like JavaBean "is-getters" to JSON
// property names - "active" has no such ambiguity either way.
public record AvailabilitySummary(
        UUID id,
        UUID doctorId,
        String doctorName,
        int dayOfWeek,
        LocalTime startTime,
        LocalTime endTime,
        int slotRangeMinutes,
        boolean active
) {
    public static AvailabilitySummary of(DoctorAvailability a) {
        return new AvailabilitySummary(
                a.getId(),
                a.getDoctor().getId(),
                a.getDoctor().getEmployee().getFullName(),
                a.getDayOfWeek(),
                a.getStartTime(),
                a.getEndTime(),
                a.getSlotRangeMinutes(),
                a.isActive()
        );
    }
}
