// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/dto/DiagnosticTestRequest.java
package com.hospital.hms.diagnostics.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record DiagnosticTestRequest(@NotBlank String name, @NotNull @DecimalMin("0") BigDecimal price) {
}
