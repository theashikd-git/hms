// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/dto/CashRegisterOpenRequest.java
package com.hospital.hms.diagnostics.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record CashRegisterOpenRequest(
        @NotNull @DecimalMin(value = "0", message = "Opening balance can't be negative") BigDecimal openingBalance
) {
}
