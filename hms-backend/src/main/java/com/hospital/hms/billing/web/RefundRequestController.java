// File: hms-backend/src/main/java/com/hospital/hms/billing/web/RefundRequestController.java
package com.hospital.hms.billing.web;

import com.hospital.hms.billing.dto.RefundRequestRequest;
import com.hospital.hms.billing.dto.RefundRequestSummary;
import com.hospital.hms.billing.dto.RefundReviewRequest;
import com.hospital.hms.billing.service.RefundRequestService;
import com.hospital.hms.shared.web.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/refund-requests")
public class RefundRequestController {

    private final RefundRequestService refundRequestService;

    public RefundRequestController(RefundRequestService refundRequestService) {
        this.refundRequestService = refundRequestService;
    }

    /** Cashier raises a refund request from the OPD Refund screen. */
    @PostMapping
    @PreAuthorize("hasAuthority('BILLING_MANAGE')")
    public ApiResponse<RefundRequestSummary> create(@Valid @RequestBody RefundRequestRequest request) {
        return ApiResponse.ok(refundRequestService.create(request), "Refund request submitted for approval");
    }

    /** Admin panel's pending-approval queue. */
    @GetMapping("/pending")
    @PreAuthorize("hasAuthority('BILLING_ADMIN')")
    public ApiResponse<List<RefundRequestSummary>> pending() {
        return ApiResponse.ok(refundRequestService.pending());
    }

    @PatchMapping("/{id}/review")
    @PreAuthorize("hasAuthority('BILLING_ADMIN')")
    public ApiResponse<RefundRequestSummary> review(@PathVariable UUID id, @Valid @RequestBody RefundReviewRequest request) {
        boolean approve = "approve".equalsIgnoreCase(request.decision());
        String message = approve ? "Refund approved" : "Refund rejected";
        return ApiResponse.ok(refundRequestService.review(id, approve, request.note()), message);
    }
}
