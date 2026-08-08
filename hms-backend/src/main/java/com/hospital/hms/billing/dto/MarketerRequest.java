// File: hms-backend/src/main/java/com/hospital/hms/billing/dto/MarketerRequest.java
package com.hospital.hms.billing.dto;

import jakarta.validation.constraints.NotBlank;

public record MarketerRequest(@NotBlank String name) {
}
