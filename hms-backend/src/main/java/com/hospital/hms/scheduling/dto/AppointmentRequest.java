// File: hms-backend/src/main/java/com/hospital/hms/scheduling/dto/AppointmentRequest.java
package com.hospital.hms.scheduling.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.OffsetDateTime;

/**
 * slotStart must be one of the values returned by GET
 * /api/v1/doctors/{doctorId}/available-slots?date=... - the server
 * recomputes slotEnd from the doctor's slot_duration_minutes and re-checks
 * the slot is still free (someone else may have booked it in the meantime).
 */
public record AppointmentRequest(
        @NotBlank String patientId,
        @NotBlank String doctorId,
        @NotNull OffsetDateTime slotStart,
        /** Optional initial status (booked/pending/...); defaults to "booked" when omitted. */
        String status
) {
}
