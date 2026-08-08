// File: hms-backend/src/main/java/com/hospital/hms/billing/dto/RefundReviewRequest.java
package com.hospital.hms.billing.dto;

import jakarta.validation.constraints.NotBlank;

/** decision: "approve" or "reject". */
public record RefundReviewRequest(@NotBlank String decision, String note) {
}
