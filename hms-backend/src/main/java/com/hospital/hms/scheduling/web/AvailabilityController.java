// File: hms-backend/src/main/java/com/hospital/hms/scheduling/web/AvailabilityController.java
package com.hospital.hms.scheduling.web;

import com.hospital.hms.scheduling.dto.AvailabilityRequest;
import com.hospital.hms.scheduling.dto.AvailabilitySummary;
import com.hospital.hms.scheduling.dto.AvailabilityUpdateRequest;
import com.hospital.hms.scheduling.dto.SetActiveRequest;
import com.hospital.hms.scheduling.service.AvailabilityService;
import com.hospital.hms.shared.web.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** Doctor Setup screen (weekly availability). Writes are SCHEDULE_MANAGE only. */
@RestController
@RequestMapping("/api/v1/doctor-availability")
public class AvailabilityController {

    private final AvailabilityService availabilityService;

    public AvailabilityController(AvailabilityService availabilityService) {
        this.availabilityService = availabilityService;
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('SCHEDULE_MANAGE','APPOINTMENT_MANAGE')")
    public ApiResponse<List<AvailabilitySummary>> list(@RequestParam(required = false) UUID doctorId) {
        return ApiResponse.ok(availabilityService.list(doctorId));
    }

    /** Returns one row per day created - more than one when applyToAllDaysExceptFriday is set. */
    @PostMapping
    @PreAuthorize("hasAuthority('SCHEDULE_MANAGE')")
    public ApiResponse<List<AvailabilitySummary>> create(@Valid @RequestBody AvailabilityRequest request) {
        return ApiResponse.ok(availabilityService.create(request), "Schedule added");
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('SCHEDULE_MANAGE')")
    public ApiResponse<AvailabilitySummary> update(@PathVariable UUID id, @Valid @RequestBody AvailabilityUpdateRequest request) {
        return ApiResponse.ok(availabilityService.update(id, request), "Schedule updated");
    }

    @PatchMapping("/{id}/active")
    @PreAuthorize("hasAuthority('SCHEDULE_MANAGE')")
    public ApiResponse<AvailabilitySummary> setActive(@PathVariable UUID id, @Valid @RequestBody SetActiveRequest request) {
        return ApiResponse.ok(availabilityService.setActive(id, request.active()), "Schedule updated");
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('SCHEDULE_MANAGE')")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        availabilityService.delete(id);
        return ApiResponse.ok(null, "Schedule deleted");
    }
}
