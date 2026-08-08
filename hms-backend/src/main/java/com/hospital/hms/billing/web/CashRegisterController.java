// File: hms-backend/src/main/java/com/hospital/hms/billing/web/CashRegisterController.java
package com.hospital.hms.billing.web;

import com.hospital.hms.billing.dto.CashCountSummary;
import com.hospital.hms.billing.dto.CashReceiveRequest;
import com.hospital.hms.billing.dto.CashRegisterOpenRequest;
import com.hospital.hms.billing.dto.CashRegisterSummary;
import com.hospital.hms.billing.service.CashRegisterService;
import com.hospital.hms.shared.web.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/cash-registers")
@PreAuthorize("hasAuthority('BILLING_MANAGE')")
public class CashRegisterController {

    private final CashRegisterService cashRegisterService;

    public CashRegisterController(CashRegisterService cashRegisterService) {
        this.cashRegisterService = cashRegisterService;
    }

    @PostMapping("/open")
    public ApiResponse<CashRegisterSummary> open(@Valid @RequestBody CashRegisterOpenRequest request) {
        return ApiResponse.ok(cashRegisterService.open(request.openingBalance()), "Register opened");
    }

    /** Null data means the current user has no open register right now. */
    @GetMapping("/active")
    public ApiResponse<CashRegisterSummary> active() {
        return ApiResponse.ok(cashRegisterService.activeForCurrentUser().orElse(null));
    }

    @GetMapping("/{id}/cash-count")
    public ApiResponse<CashCountSummary> cashCount(@PathVariable UUID id) {
        return ApiResponse.ok(cashRegisterService.cashCount(id));
    }

    @PostMapping("/{id}/close")
    public ApiResponse<CashRegisterSummary> close(@PathVariable UUID id) {
        return ApiResponse.ok(cashRegisterService.close(id), "Register closed");
    }

    /** Billing & Account's pending-handovers queue: every closed OPD register not yet received. */
    @GetMapping("/handovers/pending")
    @PreAuthorize("hasAuthority('BILLING_ACCOUNT_MANAGE')")
    public ApiResponse<List<CashRegisterSummary>> pendingHandovers() {
        return ApiResponse.ok(cashRegisterService.pendingHandovers());
    }

    @PostMapping("/handovers/{id}/receive")
    @PreAuthorize("hasAuthority('BILLING_ACCOUNT_MANAGE')")
    public ApiResponse<CashRegisterSummary> receiveHandover(@PathVariable UUID id, @Valid @RequestBody CashReceiveRequest request) {
        return ApiResponse.ok(cashRegisterService.receive(id, request.receivedAmount(), request.note()), "Handover received");
    }

    /** Billing & Account's Report: every OPD handover received in [from, to], optionally filtered by cashier/receiver Name. */
    @GetMapping("/handovers/received")
    @PreAuthorize("hasAuthority('BILLING_ACCOUNT_MANAGE')")
    public ApiResponse<List<CashRegisterSummary>> receivedHandovers(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String name
    ) {
        return ApiResponse.ok(cashRegisterService.receivedBetween(from, to, name));
    }
}
