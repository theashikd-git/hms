// File: hms-backend/src/main/java/com/hospital/hms/billing/web/OpdBillController.java
package com.hospital.hms.billing.web;

import com.hospital.hms.billing.dto.OpdBillRequest;
import com.hospital.hms.billing.dto.OpdBillSummary;
import com.hospital.hms.billing.dto.OpdDailySummary;
import com.hospital.hms.billing.service.OpdBillService;
import com.hospital.hms.shared.web.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/opd-bills")
@PreAuthorize("hasAuthority('BILLING_MANAGE')")
public class OpdBillController {

    private final OpdBillService opdBillService;

    public OpdBillController(OpdBillService opdBillService) {
        this.opdBillService = opdBillService;
    }

    @PostMapping
    public ApiResponse<OpdBillSummary> create(@Valid @RequestBody OpdBillRequest request) {
        return ApiResponse.ok(opdBillService.create(request), "Bill confirmed");
    }

    /** Backs the Refund screen's bill lookup. */
    @GetMapping("/by-bill-no/{billNo}")
    public ApiResponse<OpdBillSummary> getByBillNo(@PathVariable Long billNo) {
        return ApiResponse.ok(opdBillService.getByBillNo(billNo));
    }

    @GetMapping("/daily-summary")
    public ApiResponse<List<OpdDailySummary>> dailySummary(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ApiResponse.ok(opdBillService.dailySummary(date));
    }
}
