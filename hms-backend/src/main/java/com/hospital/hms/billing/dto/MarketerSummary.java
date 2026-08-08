// File: hms-backend/src/main/java/com/hospital/hms/billing/dto/MarketerSummary.java
package com.hospital.hms.billing.dto;

import com.hospital.hms.billing.entity.Marketer;

import java.util.UUID;

public record MarketerSummary(UUID id, String name) {
    public static MarketerSummary of(Marketer m) {
        return new MarketerSummary(m.getId(), m.getName());
    }
}
