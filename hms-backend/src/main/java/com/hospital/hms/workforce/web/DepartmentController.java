// File: hms-backend/src/main/java/com/hospital/hms/workforce/web/DepartmentController.java
package com.hospital.hms.workforce.web;

import com.hospital.hms.shared.web.ApiResponse;
import com.hospital.hms.workforce.dto.DepartmentRequest;
import com.hospital.hms.workforce.dto.DepartmentSummary;
import com.hospital.hms.workforce.service.DepartmentService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Admin > Departments. Reads are open to anyone who can manage schedules OR
 * book appointments (Receptionist needs the department list to pick a
 * doctor by department when booking); writes are SCHEDULE_MANAGE only.
 */
@RestController
@RequestMapping("/api/v1/departments")
public class DepartmentController {

    private final DepartmentService departmentService;

    public DepartmentController(DepartmentService departmentService) {
        this.departmentService = departmentService;
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('SCHEDULE_MANAGE','APPOINTMENT_MANAGE')")
    public ApiResponse<List<DepartmentSummary>> list() {
        return ApiResponse.ok(departmentService.list());
    }

    @PostMapping
    @PreAuthorize("hasAuthority('SCHEDULE_MANAGE')")
    public ApiResponse<DepartmentSummary> create(@Valid @RequestBody DepartmentRequest request) {
        return ApiResponse.ok(departmentService.create(request), "Department created");
    }
}
