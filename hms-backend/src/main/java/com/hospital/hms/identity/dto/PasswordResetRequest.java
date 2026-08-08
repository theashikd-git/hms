// File: hms-backend/src/main/java/com/hospital/hms/identity/dto/PasswordResetRequest.java
package com.hospital.hms.identity.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Admin > Users "Reset Password" action - admin sets a new temporary password directly. */
public record PasswordResetRequest(
        @NotBlank @Size(min = 8, message = "must be at least 8 characters") String newPassword
) {
}
