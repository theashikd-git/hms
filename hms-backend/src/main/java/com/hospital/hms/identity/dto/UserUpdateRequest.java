// File: hms-backend/src/main/java/com/hospital/hms/identity/dto/UserUpdateRequest.java
package com.hospital.hms.identity.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

/**
 * Admin > Users edit form: change name/designation/email and the role set.
 * Username and password are not editable here - username is the immutable
 * login identifier, and password changes go through the separate
 * reset-password action (UserService.resetPassword) instead.
 */
public record UserUpdateRequest(
        @NotBlank String fullName,
        @NotBlank String designation,
        String email,
        @NotEmpty(message = "select at least one role") List<String> roles
) {
}
