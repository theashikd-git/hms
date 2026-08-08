// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/dto/DiagBillItemRequest.java
package com.hospital.hms.diagnostics.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record DiagBillItemRequest(
        // Which catalog test this line is for - required, unlike OPD's
        // optional doctorId, since Diagnostics has no freeform/manual line
        // item concept: every line is a test picked from the admin-managed
        // catalog (per user request: "test name will be from the admin panel").
        @NotBlank String testId,
        @NotBlank String description,
        @NotNull @DecimalMin("0") BigDecimal unitPrice,
        @Min(1) int quantity
) {
}
