// File: hms-backend/src/main/java/com/hospital/hms/billing/dto/RefundRequestSummary.java
package com.hospital.hms.billing.dto;

import com.hospital.hms.billing.entity.RefundRequest;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record RefundRequestSummary(
        UUID id,
        UUID billId,
        Long billNo,
        BigDecimal billNetPayable,
        BigDecimal requestedAmount,
        String reason,
        String status,
        String reviewNote,
        OffsetDateTime createdAt,
        UUID requestedBy
) {
    public static RefundRequestSummary of(RefundRequest rr) {
        return new RefundRequestSummary(
                rr.getId(), rr.getBill().getId(), rr.getBill().getBillNo(), rr.getBill().getNetPayable(),
                rr.getRequestedAmount(), rr.getReason(), rr.getStatus(), rr.getReviewNote(),
                rr.getCreatedAt(), rr.getCreatedBy());
    }
}
