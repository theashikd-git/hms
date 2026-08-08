// File: hms-backend/src/main/java/com/hospital/hms/billing/dto/RefundRequestRequest.java
package com.hospital.hms.billing.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record RefundRequestRequest(
        @NotNull Long billNo,
        @NotNull @DecimalMin(value = "0.01", message = "Refund amount must be greater than zero") BigDecimal requestedAmount,
        @NotBlank String reason
) {
}
