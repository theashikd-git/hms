// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/dto/CashReceiveRequest.java
package com.hospital.hms.diagnostics.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

/** Billing & Account's confirmation of a cash handover - the amount actually received, reconciled against the register's closing_balance client-side. */
public record CashReceiveRequest(
        @NotNull @DecimalMin(value = "0", message = "Received amount can't be negative") BigDecimal receivedAmount,
        String note
) {
}
