// File: hms-backend/src/main/java/com/hospital/hms/workforce/dto/DepartmentSummary.java
package com.hospital.hms.workforce.dto;

import com.hospital.hms.workforce.entity.Department;

import java.util.UUID;

public record DepartmentSummary(UUID id, Long departmentNumber, String name) {
    public static DepartmentSummary of(Department d) {
        return new DepartmentSummary(d.getId(), d.getDepartmentNumber(), d.getName());
    }
}
