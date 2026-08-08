// File: hms-backend/src/main/java/com/hospital/hms/scheduling/web/AppointmentController.java
package com.hospital.hms.scheduling.web;

import com.hospital.hms.patient.dto.PatientDetail;
import com.hospital.hms.scheduling.dto.AppointmentRequest;
import com.hospital.hms.scheduling.dto.AppointmentStatusUpdateRequest;
import com.hospital.hms.scheduling.dto.AppointmentSummary;
import com.hospital.hms.scheduling.dto.ConfirmationRequest;
import com.hospital.hms.scheduling.dto.DailySlotSummary;
import com.hospital.hms.scheduling.dto.DoctorScheduleSummary;
import com.hospital.hms.scheduling.service.AppointmentService;
import com.hospital.hms.shared.web.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Staff/Receptionist booking flow (available-slots, book, daily-summary,
 * confirmation) and the Appointment Report / Schedule Summary screens - all
 * gated by APPOINTMENT_MANAGE or SCHEDULE_MANAGE (both roles need to see
 * appointments; only APPOINTMENT_MANAGE can create/confirm one).
 */
@RestController
@RequestMapping("/api/v1")
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @GetMapping("/doctors/{doctorId}/available-slots")
    @PreAuthorize("hasAnyAuthority('APPOINTMENT_MANAGE','SCHEDULE_MANAGE')")
    public ApiResponse<List<OffsetDateTime>> availableSlots(
            @PathVariable UUID doctorId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ApiResponse.ok(appointmentService.availableSlots(doctorId, date));
    }

    /** Screen 3 (Daily Summary) and the booking screen's slot grid share this. */
    @GetMapping("/doctors/{doctorId}/daily-summary")
    @PreAuthorize("hasAnyAuthority('APPOINTMENT_MANAGE','SCHEDULE_MANAGE')")
    public ApiResponse<List<DailySlotSummary>> dailySummary(
            @PathVariable UUID doctorId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ApiResponse.ok(appointmentService.dailySummary(doctorId, date));
    }

    @PostMapping("/appointments")
    @PreAuthorize("hasAuthority('APPOINTMENT_MANAGE')")
    public ApiResponse<AppointmentSummary> book(@Valid @RequestBody AppointmentRequest request) {
        return ApiResponse.ok(appointmentService.book(request), "Appointment booked");
    }

    @PatchMapping("/appointments/{id}/confirmation")
    @PreAuthorize("hasAuthority('APPOINTMENT_MANAGE')")
    public ApiResponse<AppointmentSummary> setConfirmation(@PathVariable UUID id, @Valid @RequestBody ConfirmationRequest request) {
        return ApiResponse.ok(appointmentService.setConfirmed(id, request.confirmed()), "Confirmation updated");
    }

    /** Booking modal's Status dropdown; the card grid's delete/cancel icon calls this with status="cancelled". */
    @PatchMapping("/appointments/{id}/status")
    @PreAuthorize("hasAuthority('APPOINTMENT_MANAGE')")
    public ApiResponse<AppointmentSummary> setStatus(@PathVariable UUID id, @Valid @RequestBody AppointmentStatusUpdateRequest request) {
        return ApiResponse.ok(appointmentService.setStatus(id, request.status()), "Status updated");
    }

    /**
     * Booking modal's "Appointment ID -> Fetch" field, keyed off the
     * friendly integer app_id (V15) - also used by the Registration screen's
     * own App.Id/Fetch.
     */
    @GetMapping("/appointments/by-app-id/{appId}/patient-info")
    @PreAuthorize("hasAuthority('APPOINTMENT_MANAGE')")
    public ApiResponse<PatientDetail> patientInfo(@PathVariable Long appId) {
        return ApiResponse.ok(appointmentService.patientInfoForAppId(appId));
    }

    /**
     * Backs both the booking screen's "appointments on this date" table
     * (pass date) and the Appointment Report screen (pass from/to plus the
     * other filters).
     */
    @GetMapping("/appointments")
    @PreAuthorize("hasAnyAuthority('APPOINTMENT_MANAGE','SCHEDULE_MANAGE')")
    public ApiResponse<List<AppointmentSummary>> search(
            @RequestParam(required = false) UUID doctorId,
            @RequestParam(required = false) UUID departmentId,
            @RequestParam(required = false) String specialty,
            @RequestParam(required = false) String patientName,
            @RequestParam(required = false) String patientRegNo,
            @RequestParam(required = false) String token,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return ApiResponse.ok(appointmentService.search(
                doctorId, departmentId, specialty, patientName, patientRegNo, token, status, date, from, to));
    }

    @GetMapping("/schedule-summary")
    @PreAuthorize("hasAnyAuthority('APPOINTMENT_MANAGE','SCHEDULE_MANAGE')")
    public ApiResponse<List<DoctorScheduleSummary>> scheduleSummary(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) UUID doctorId
    ) {
        return ApiResponse.ok(appointmentService.scheduleSummary(date, doctorId));
    }
}
