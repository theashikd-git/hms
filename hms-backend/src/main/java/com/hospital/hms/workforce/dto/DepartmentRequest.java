// File: hms-backend/src/main/java/com/hospital/hms/workforce/dto/DepartmentRequest.java
package com.hospital.hms.workforce.dto;

import jakarta.validation.constraints.NotBlank;

public record DepartmentRequest(@NotBlank String name) {
}
