// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/dto/DiagBillSummary.java
package com.hospital.hms.diagnostics.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record DiagBillSummary(
        UUID id,
        Long diagId,
        UUID patientId,
        String patientNumber,
        String patientName,
        UUID registerId,
        BigDecimal subTotal,
        BigDecimal discount,
        BigDecimal netPayable,
        String paymentMethod,
        BigDecimal cashReceived,
        BigDecimal changeAmount,
        String status,
        OffsetDateTime createdAt,
        List<DiagBillItemSummary> items,
        // Who confirmed this bill, by Name (not username) - shown on the
        // printed Diagnostics receipt per explicit user request ("name will
        // show every places like the opd, diagnostics print").
        String billedByName
) {
}
