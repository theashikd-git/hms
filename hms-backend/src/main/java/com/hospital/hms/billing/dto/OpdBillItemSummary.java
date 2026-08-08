// File: hms-backend/src/main/java/com/hospital/hms/billing/dto/OpdBillItemSummary.java
package com.hospital.hms.billing.dto;

import com.hospital.hms.billing.entity.OpdBillItem;

import java.math.BigDecimal;
import java.util.UUID;

public record OpdBillItemSummary(
        UUID id, UUID doctorId, String description, BigDecimal unitPrice, int quantity, BigDecimal lineTotal
) {
    public static OpdBillItemSummary of(OpdBillItem i) {
        return new OpdBillItemSummary(i.getId(), i.getDoctorId(), i.getDescription(), i.getUnitPrice(), i.getQuantity(), i.getLineTotal());
    }
}
