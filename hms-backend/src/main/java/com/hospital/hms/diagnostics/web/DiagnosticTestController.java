// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/web/DiagnosticTestController.java
package com.hospital.hms.diagnostics.web;

import com.hospital.hms.diagnostics.dto.DiagnosticTestRequest;
import com.hospital.hms.diagnostics.dto.DiagnosticTestSummary;
import com.hospital.hms.diagnostics.service.DiagnosticTestService;
import com.hospital.hms.shared.web.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Admin-managed test catalog (name + price). Reads have no permission gate
 * beyond being logged in - the diagnostics bill's test picker needs the
 * list (optional ?name= search filter), and per explicit user request the
 * Information module (visible to every role) also reads this list, so
 * gating it to a specific module's permission would exclude roles that
 * have no reason to hold that permission otherwise. Writes are
 * DIAGNOSTIC_ADMIN only - same split as MarketerController's
 * BILLING_ADMIN-gated writes.
 */
@RestController
@RequestMapping("/api/v1/diagnostic-tests")
public class DiagnosticTestController {

    private final DiagnosticTestService testService;

    public DiagnosticTestController(DiagnosticTestService testService) {
        this.testService = testService;
    }

    @GetMapping
    public ApiResponse<List<DiagnosticTestSummary>> list(@RequestParam(required = false) String name) {
        return ApiResponse.ok(testService.list(name));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('DIAGNOSTIC_ADMIN')")
    public ApiResponse<DiagnosticTestSummary> create(@Valid @RequestBody DiagnosticTestRequest request) {
        return ApiResponse.ok(testService.create(request), "Test created");
    }
}
