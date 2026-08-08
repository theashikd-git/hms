// File: hms-backend/src/main/java/com/hospital/hms/identity/dto/UserCreateRequest.java
package com.hospital.hms.identity.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * A user can hold multiple roles (identity.user_roles is many-to-many) - a
 * receptionist who also covers billing gets both roles rather than needing a
 * second account. The role list itself is data (identity.roles), not a fixed
 * enum, so new roles for future modules don't need a code change here.
 * fullName/designation are required (V21) - per explicit user request, the
 * Name is what's shown everywhere in the UI instead of the login username.
 */
public record UserCreateRequest(
        @NotBlank String username,
        String email,
        @NotBlank @Size(min = 8, message = "must be at least 8 characters") String password,
        @NotBlank String fullName,
        @NotBlank String designation,
        @NotEmpty(message = "select at least one role") List<String> roles
) {
}
