// File: hms-backend/src/main/java/com/hospital/hms/identity/dto/RoleSummary.java
package com.hospital.hms.identity.dto;

import java.util.UUID;

/**
 * Roles available to assign to a user, read from identity.roles rather than
 * hardcoded in the frontend - new roles (new modules, finer-grained access)
 * just need a row in that table and immediately show up in the New User form.
 */
public record RoleSummary(UUID id, String name, String description) {
}
