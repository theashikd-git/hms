// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/web/DiagBillController.java
package com.hospital.hms.diagnostics.web;

import com.hospital.hms.diagnostics.dto.DiagBillRequest;
import com.hospital.hms.diagnostics.dto.DiagBillSummary;
import com.hospital.hms.diagnostics.dto.DiagDailySummary;
import com.hospital.hms.diagnostics.service.DiagBillService;
import com.hospital.hms.shared.web.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/diag-bills")
@PreAuthorize("hasAuthority('DIAGNOSTIC_MANAGE')")
public class DiagBillController {

    private final DiagBillService diagBillService;

    public DiagBillController(DiagBillService diagBillService) {
        this.diagBillService = diagBillService;
    }

    @PostMapping
    public ApiResponse<DiagBillSummary> create(@Valid @RequestBody DiagBillRequest request) {
        return ApiResponse.ok(diagBillService.create(request), "Bill confirmed");
    }

    /** Backs the Refund screen's bill lookup. */
    @GetMapping("/by-diag-id/{diagId}")
    public ApiResponse<DiagBillSummary> getByDiagId(@PathVariable Long diagId) {
        return ApiResponse.ok(diagBillService.getByDiagId(diagId));
    }

    @GetMapping("/daily-summary")
    public ApiResponse<List<DiagDailySummary>> dailySummary(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ApiResponse.ok(diagBillService.dailySummary(date));
    }
}
