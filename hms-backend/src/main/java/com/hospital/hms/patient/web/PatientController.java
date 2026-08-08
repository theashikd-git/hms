// File: hms-backend/src/main/java/com/hospital/hms/patient/web/PatientController.java
package com.hospital.hms.patient.web;

import com.hospital.hms.patient.dto.PatientDetail;
import com.hospital.hms.patient.dto.PatientRequest;
import com.hospital.hms.patient.dto.PatientSummary;
import com.hospital.hms.patient.service.PatientService;
import com.hospital.hms.shared.web.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/patients")
public class PatientController {

    private final PatientService patientService;

    public PatientController(PatientService patientService) {
        this.patientService = patientService;
    }

    @PostMapping
    @PreAuthorize("hasAuthority('PATIENT_CREATE')")
    public ApiResponse<PatientDetail> register(@Valid @RequestBody PatientRequest request) {
        return ApiResponse.ok(patientService.register(request), "Patient registered");
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('PATIENT_UPDATE')")
    public ApiResponse<PatientDetail> update(@PathVariable UUID id, @Valid @RequestBody PatientRequest request) {
        return ApiResponse.ok(patientService.update(id, request), "Patient updated");
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('PATIENT_VIEW')")
    public ApiResponse<PatientDetail> get(@PathVariable UUID id) {
        return ApiResponse.ok(patientService.get(id));
    }

    /** Backs the Search Patient screen; every parameter is optional. */
    @GetMapping
    @PreAuthorize("hasAuthority('PATIENT_VIEW')")
    public ApiResponse<List<PatientSummary>> search(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime to,
            @RequestParam(required = false) String patientNumber,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String gender,
            @RequestParam(required = false) String religion,
            @RequestParam(required = false) String mobile,
            @RequestParam(required = false) String address,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateOfBirth
    ) {
        return ApiResponse.ok(patientService.search(from, to, patientNumber, name, gender, religion, mobile, address, dateOfBirth));
    }

    /** Appointment Booking modal's Contact-field auto-search (own mobile or a guardian's contact number). */
    @GetMapping("/by-contact")
    @PreAuthorize("hasAuthority('PATIENT_VIEW')")
    public ApiResponse<List<PatientSummary>> byContact(@RequestParam String contact) {
        return ApiResponse.ok(patientService.searchByContact(contact));
    }
}