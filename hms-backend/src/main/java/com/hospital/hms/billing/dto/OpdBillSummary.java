// File: hms-backend/src/main/java/com/hospital/hms/billing/dto/OpdBillSummary.java
package com.hospital.hms.billing.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record OpdBillSummary(
        UUID id,
        Long billNo,
        UUID patientId,
        String patientNumber,
        String patientName,
        UUID registerId,
        UUID marketerId,
        String marketerName,
        BigDecimal subTotal,
        BigDecimal discount,
        BigDecimal netPayable,
        String paymentMethod,
        BigDecimal cashReceived,
        BigDecimal changeAmount,
        String status,
        OffsetDateTime createdAt,
        List<OpdBillItemSummary> items,
        // Who confirmed this bill, by Name (not username) - shown on the
        // printed OPD receipt per explicit user request ("name will show
        // every places like the opd, diagnostics print").
        String billedByName
) {
}
