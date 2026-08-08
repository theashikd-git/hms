// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/dto/CashCountSummary.java
package com.hospital.hms.diagnostics.dto;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * "Cash Count" screen: a live, computed-on-demand view of a still-open
 * register - sum of confirmed Diagnostics bills under it, minus any refunds
 * already approved against those bills. Not persisted; see
 * CashRegisterService.cashCount().
 */
public record CashCountSummary(
        UUID registerId,
        BigDecimal openingBalance,
        BigDecimal totalCollected,
        BigDecimal totalRefunded,
        BigDecimal runningBalance,
        long billCount
) {
}
