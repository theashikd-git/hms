// File: hms-backend/src/main/java/com/hospital/hms/billing/dto/OpdBillRequest.java
package com.hospital.hms.billing.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;

public record OpdBillRequest(
        @NotBlank String patientId,
        String marketerId,
        @NotEmpty List<@Valid OpdBillItemRequest> items,
        @NotNull @DecimalMin("0") BigDecimal discount,
        @NotBlank String paymentMethod,
        @NotNull @DecimalMin("0") BigDecimal cashReceived
) {
}
