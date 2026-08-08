// File: hms-backend/src/main/java/com/hospital/hms/identity/dto/UserSummary.java
package com.hospital.hms.identity.dto;

import java.util.List;
import java.util.UUID;

public record UserSummary(UUID id, Long userNumber, String username, String email, String fullName, String designation, String status, List<String> roles) {
}
