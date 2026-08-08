// File: hms-backend/src/main/java/com/hospital/hms/scheduling/web/DoctorController.java
package com.hospital.hms.scheduling.web;

import com.hospital.hms.scheduling.dto.DoctorRequest;
import com.hospital.hms.scheduling.dto.DoctorSummary;
import com.hospital.hms.scheduling.service.AppointmentService;
import com.hospital.hms.scheduling.service.DoctorService;
import com.hospital.hms.shared.web.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Doctors screen (list/search) + Doctor Setup's doctor picker, also used by
 * OPD Billing's "Select Doctor" search (a bill needs a doctor attached to
 * price it) and the Information module (visible to every role). Reads have
 * no permission gate beyond being logged in - doctor name/department/fee is
 * reference data every module ends up needing to look up one way or
 * another, and gating it to a specific module's permission kept excluding
 * whichever role hadn't been thought of yet (Front Desk, then Information).
 * Writes remain SCHEDULE_MANAGE only.
 */
@RestController
@RequestMapping("/api/v1/doctors")
public class DoctorController {

    private final DoctorService doctorService;
    private final AppointmentService appointmentService;

    public DoctorController(DoctorService doctorService, AppointmentService appointmentService) {
        this.doctorService = doctorService;
        this.appointmentService = appointmentService;
    }

    /**
     * name/departmentId/designation/specialty are the Doctors screen's search
     * filters. availableOn is the Appointment booking screen's "Available
     * Slot's Doctor" checkbox: when set, only doctors with at least one free
     * slot on that date are returned.
     */
    @GetMapping
    public ApiResponse<List<DoctorSummary>> list(
            @RequestParam(required = false) String name,
            @RequestParam(required = false) UUID departmentId,
            @RequestParam(required = false) String designation,
            @RequestParam(required = false) String specialty,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate availableOn
    ) {
        List<DoctorSummary> results = doctorService.search(name, departmentId, designation, specialty);
        if (availableOn != null) {
            Set<UUID> availableDoctorIds = appointmentService.doctorsWithAvailableSlots(
                    results.stream().map(DoctorSummary::id).toList(), availableOn);
            results = results.stream().filter(d -> availableDoctorIds.contains(d.id())).toList();
        }
        return ApiResponse.ok(results);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('SCHEDULE_MANAGE')")
    public ApiResponse<DoctorSummary> create(@Valid @RequestBody DoctorRequest request) {
        return ApiResponse.ok(doctorService.create(request), "Doctor added");
    }

    /** Admin > Doctors' Edit form - covers every field including fees. */
    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('SCHEDULE_MANAGE')")
    public ApiResponse<DoctorSummary> update(@PathVariable UUID id, @Valid @RequestBody DoctorRequest request) {
        return ApiResponse.ok(doctorService.update(id, request), "Doctor updated");
    }
}
