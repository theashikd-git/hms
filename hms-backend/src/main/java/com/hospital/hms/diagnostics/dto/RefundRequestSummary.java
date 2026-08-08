// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/dto/RefundRequestSummary.java
package com.hospital.hms.diagnostics.dto;

import com.hospital.hms.diagnostics.entity.DiagRefundRequest;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record RefundRequestSummary(
        UUID id,
        UUID billId,
        Long diagId,
        BigDecimal billNetPayable,
        BigDecimal requestedAmount,
        String reason,
        String status,
        String reviewNote,
        OffsetDateTime createdAt,
        UUID requestedBy
) {
    public static RefundRequestSummary of(DiagRefundRequest rr) {
        return new RefundRequestSummary(
                rr.getId(), rr.getBill().getId(), rr.getBill().getDiagId(), rr.getBill().getNetPayable(),
                rr.getRequestedAmount(), rr.getReason(), rr.getStatus(), rr.getReviewNote(),
                rr.getCreatedAt(), rr.getCreatedBy());
    }
}
