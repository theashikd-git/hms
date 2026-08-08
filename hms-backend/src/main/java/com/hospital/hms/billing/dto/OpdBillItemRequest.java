// File: hms-backend/src/main/java/com/hospital/hms/billing/dto/OpdBillItemRequest.java
package com.hospital.hms.billing.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record OpdBillItemRequest(
        // Optional - set when this line is a doctor consultation added via
        // "Add Services" search (auto-priced from the doctor's outdoor fee);
        // null for a manual/freeform line item.
        String doctorId,
        @NotBlank String description,
        @NotNull @DecimalMin("0") BigDecimal unitPrice,
        @Min(1) int quantity
) {
}
