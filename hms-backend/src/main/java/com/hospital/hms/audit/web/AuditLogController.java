// File: hms-backend/src/main/java/com/hospital/hms/audit/web/AuditLogController.java
package com.hospital.hms.audit.web;

import com.hospital.hms.audit.dto.AuditLogSummary;
import com.hospital.hms.audit.service.AuditLogService;
import com.hospital.hms.shared.web.ApiResponse;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/audit-logs")
@PreAuthorize("hasAuthority('AUDIT_LOG_VIEW')")
public class AuditLogController {

    private final AuditLogService auditLogService;

    public AuditLogController(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    /** Activity Log search: From/To date required, HID/OPD ID/DIAG ID/Name all optional filters. */
    @GetMapping
    public ApiResponse<List<AuditLogSummary>> search(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String hid,
            @RequestParam(required = false) Long opdId,
            @RequestParam(required = false) Long diagId,
            @RequestParam(required = false) String name
    ) {
        return ApiResponse.ok(auditLogService.search(from, to, hid, opdId, diagId, name));
    }
}
