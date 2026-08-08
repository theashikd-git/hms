// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/dto/DiagBillItemSummary.java
package com.hospital.hms.diagnostics.dto;

import com.hospital.hms.diagnostics.entity.DiagBillItem;

import java.math.BigDecimal;
import java.util.UUID;

public record DiagBillItemSummary(
        UUID id, UUID testId, String testName, String description, BigDecimal unitPrice, int quantity, BigDecimal lineTotal
) {
    public static DiagBillItemSummary of(DiagBillItem i) {
        return new DiagBillItemSummary(
                i.getId(), i.getTest().getId(), i.getTest().getName(), i.getDescription(),
                i.getUnitPrice(), i.getQuantity(), i.getLineTotal());
    }
}
