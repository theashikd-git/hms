// File: hms-backend/src/main/java/com/hospital/hms/scheduling/dto/SetActiveRequest.java
package com.hospital.hms.scheduling.dto;

/** Body for the IsActive toggle on the Doctor Setup schedule table. */
public record SetActiveRequest(boolean active) {
}
