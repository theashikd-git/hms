// File: hms-backend/src/main/java/com/hospital/hms/scheduling/dto/AppointmentStatusUpdateRequest.java
package com.hospital.hms.scheduling.dto;

import jakarta.validation.constraints.NotBlank;

/** Body for the Status dropdown in the Appointment Booking modal - also backs the card grid's cancel (trash) action. */
public record AppointmentStatusUpdateRequest(@NotBlank String status) {
}
