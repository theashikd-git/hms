// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/dto/CashRegisterSummary.java
package com.hospital.hms.diagnostics.dto;

import com.hospital.hms.diagnostics.entity.DiagCashRegister;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record CashRegisterSummary(
        UUID id,
        OffsetDateTime openedAt,
        BigDecimal openingBalance,
        OffsetDateTime closedAt,
        BigDecimal closingBalance,
        BigDecimal totalCollected,
        BigDecimal totalRefunded,
        String status,
        UUID cashierId,
        String cashierName,
        OffsetDateTime receivedAt,
        BigDecimal receivedAmount,
        UUID receivedBy,
        String receivedByName,
        String receivedNote
) {
    public static CashRegisterSummary of(DiagCashRegister r) {
        return of(r, null, null);
    }

    /** cashierName/receivedByName (V21: Name, not username) are only resolved for the Billing & Account handover lists - see DiagCashRegisterService.pendingHandovers()/receivedBetween(). */
    public static CashRegisterSummary of(DiagCashRegister r, String cashierName, String receivedByName) {
        return new CashRegisterSummary(
                r.getId(), r.getOpenedAt(), r.getOpeningBalance(), r.getClosedAt(), r.getClosingBalance(),
                r.getTotalCollected(), r.getTotalRefunded(), r.getStatus(),
                r.getCreatedBy(), cashierName,
                r.getReceivedAt(), r.getReceivedAmount(), r.getReceivedBy(), receivedByName, r.getReceivedNote());
    }
}
