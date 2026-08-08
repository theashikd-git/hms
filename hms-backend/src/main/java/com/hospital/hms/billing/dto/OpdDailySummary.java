// File: hms-backend/src/main/java/com/hospital/hms/billing/dto/OpdDailySummary.java
package com.hospital.hms.billing.dto;

import java.math.BigDecimal;

/**
 * One row of the Daily Summary screen: every bill this cashier confirmed on
 * a given day, with the OPD ID (bill_no), patient name, amount and which
 * doctor(s) were billed on it - a per-bill list, not an aggregate count
 * (per user request: "we will see with the opd id, patient name, amount,
 * and doctor name").
 */
public record OpdDailySummary(Long billNo, String patientName, BigDecimal amount, String doctorNames, String status) {
}
