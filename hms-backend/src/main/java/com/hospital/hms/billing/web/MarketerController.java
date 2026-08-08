// File: hms-backend/src/main/java/com/hospital/hms/billing/web/MarketerController.java
package com.hospital.hms.billing.web;

import com.hospital.hms.billing.dto.MarketerRequest;
import com.hospital.hms.billing.dto.MarketerSummary;
import com.hospital.hms.billing.service.MarketerService;
import com.hospital.hms.shared.web.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Admin-managed referral-source list. Reads are open to any billing user
 * (the OPD bill's Marketer dropdown needs the list); writes are BILLING_ADMIN
 * only - same split as DepartmentController's SCHEDULE_MANAGE-gated writes.
 */
@RestController
@RequestMapping("/api/v1/marketers")
public class MarketerController {

    private final MarketerService marketerService;

    public MarketerController(MarketerService marketerService) {
        this.marketerService = marketerService;
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('BILLING_MANAGE','BILLING_ADMIN')")
    public ApiResponse<List<MarketerSummary>> list() {
        return ApiResponse.ok(marketerService.list());
    }

    @PostMapping
    @PreAuthorize("hasAuthority('BILLING_ADMIN')")
    public ApiResponse<MarketerSummary> create(@Valid @RequestBody MarketerRequest request) {
        return ApiResponse.ok(marketerService.create(request), "Marketer created");
    }
}
