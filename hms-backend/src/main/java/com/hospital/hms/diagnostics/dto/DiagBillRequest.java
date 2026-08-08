// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/dto/DiagBillRequest.java
package com.hospital.hms.diagnostics.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;

// No marketerId - Diagnostics has no referral-source concept on its
// Patient Info screen (per user request, this module is "the same as opd"
// minus the doctor field, and the marketer field was never mentioned as
// carrying over).
public record DiagBillRequest(
        @NotBlank String patientId,
        @NotEmpty List<@Valid DiagBillItemRequest> items,
        @NotNull @DecimalMin("0") BigDecimal discount,
        @NotBlank String paymentMethod,
        @NotNull @DecimalMin("0") BigDecimal cashReceived
) {
}
