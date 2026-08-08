// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/web/DiagRefundRequestController.java
package com.hospital.hms.diagnostics.web;

import com.hospital.hms.diagnostics.dto.RefundRequestRequest;
import com.hospital.hms.diagnostics.dto.RefundRequestSummary;
import com.hospital.hms.diagnostics.dto.RefundReviewRequest;
import com.hospital.hms.diagnostics.service.DiagRefundRequestService;
import com.hospital.hms.shared.web.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/diag-refund-requests")
public class DiagRefundRequestController {

    private final DiagRefundRequestService refundRequestService;

    public DiagRefundRequestController(DiagRefundRequestService refundRequestService) {
        this.refundRequestService = refundRequestService;
    }

    /** Cashier raises a refund request from the Diagnostics Refund screen. */
    @PostMapping
    @PreAuthorize("hasAuthority('DIAGNOSTIC_MANAGE')")
    public ApiResponse<RefundRequestSummary> create(@Valid @RequestBody RefundRequestRequest request) {
        return ApiResponse.ok(refundRequestService.create(request), "Refund request submitted for approval");
    }

    /** Admin panel's "Refund, Diagnostics" pending-approval queue. */
    @GetMapping("/pending")
    @PreAuthorize("hasAuthority('DIAGNOSTIC_ADMIN')")
    public ApiResponse<List<RefundRequestSummary>> pending() {
        return ApiResponse.ok(refundRequestService.pending());
    }

    @PatchMapping("/{id}/review")
    @PreAuthorize("hasAuthority('DIAGNOSTIC_ADMIN')")
    public ApiResponse<RefundRequestSummary> review(@PathVariable UUID id, @Valid @RequestBody RefundReviewRequest request) {
        boolean approve = "approve".equalsIgnoreCase(request.decision());
        String message = approve ? "Refund approved" : "Refund rejected";
        return ApiResponse.ok(refundRequestService.review(id, approve, request.note()), message);
    }
}
