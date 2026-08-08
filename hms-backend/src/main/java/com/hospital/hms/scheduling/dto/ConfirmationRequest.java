// File: hms-backend/src/main/java/com/hospital/hms/scheduling/dto/ConfirmationRequest.java
package com.hospital.hms.scheduling.dto;

/** Body for the Yes/No confirmation toggle on the Daily Summary sheet. */
public record ConfirmationRequest(boolean confirmed) {
}
