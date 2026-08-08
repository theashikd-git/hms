// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/dto/DiagnosticTestSummary.java
package com.hospital.hms.diagnostics.dto;

import com.hospital.hms.diagnostics.entity.DiagnosticTest;

import java.math.BigDecimal;
import java.util.UUID;

public record DiagnosticTestSummary(UUID id, Long testNumber, String name, BigDecimal price) {
    public static DiagnosticTestSummary of(DiagnosticTest t) {
        return new DiagnosticTestSummary(t.getId(), t.getTestNumber(), t.getName(), t.getPrice());
    }
}
