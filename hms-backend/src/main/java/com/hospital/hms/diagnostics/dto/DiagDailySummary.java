// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/dto/DiagDailySummary.java
package com.hospital.hms.diagnostics.dto;

import java.math.BigDecimal;

/**
 * One row of the Diagnostics Daily Summary screen: every bill this cashier
 * confirmed on a given day, with the DIAG ID (diag_id), patient name,
 * amount and which test(s) were billed on it, plus Paid/Refunded status -
 * structural mirror of billing.OpdDailySummary with testNames instead of
 * doctorNames.
 */
public record DiagDailySummary(Long diagId, String patientName, BigDecimal amount, String testNames, String status) {
}
