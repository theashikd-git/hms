// File: hms-backend/src/main/java/com/hospital/hms/scheduling/service/AppointmentService.java
package com.hospital.hms.scheduling.service;

import com.hospital.hms.audit.service.AuditLogService;
import com.hospital.hms.audit.util.DiffBuilder;
import com.hospital.hms.patient.dto.PatientDetail;
import com.hospital.hms.patient.entity.Patient;
import com.hospital.hms.patient.repository.PatientRepository;
import com.hospital.hms.patient.repository.PatientSpecifications;
import com.hospital.hms.scheduling.dto.AppointmentRequest;
import com.hospital.hms.scheduling.dto.AppointmentSummary;
import com.hospital.hms.scheduling.dto.DailySlotSummary;
import com.hospital.hms.scheduling.dto.DoctorScheduleSummary;
import com.hospital.hms.scheduling.dto.DoctorSummary;
import com.hospital.hms.scheduling.entity.Appointment;
import com.hospital.hms.scheduling.entity.Doctor;
import com.hospital.hms.scheduling.entity.DoctorAvailability;
import com.hospital.hms.scheduling.repository.AppointmentRepository;
import com.hospital.hms.scheduling.repository.AppointmentSpecifications;
import com.hospital.hms.scheduling.repository.DoctorAvailabilityRepository;
import com.hospital.hms.shared.exception.BusinessRuleException;
import com.hospital.hms.shared.exception.ResourceNotFoundException;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * The Staff/Receptionist side of the module: browse a doctor's slots for a
 * date (Daily Summary / booking grid), then book one for a patient. Every
 * slot-generation path (availableSlots, dailySummary, doctorsWithAvailableSlots,
 * scheduleSummary, book) goes through generateDaySlots() so they can never
 * disagree with each other about what a "slot" is for a given doctor/date.
 */
@Service
public class AppointmentService {

    private final AppointmentRepository appointments;
    private final DoctorAvailabilityRepository availabilities;
    private final DoctorService doctorService;
    private final PatientRepository patients;
    private final AppointmentNumberGenerator numberGenerator;
    private final AuditLogService auditLog;

    public AppointmentService(AppointmentRepository appointments, DoctorAvailabilityRepository availabilities,
                               DoctorService doctorService, PatientRepository patients,
                               AppointmentNumberGenerator numberGenerator, AuditLogService auditLog) {
        this.appointments = appointments;
        this.availabilities = availabilities;
        this.doctorService = doctorService;
        this.patients = patients;
        this.numberGenerator = numberGenerator;
        this.auditLog = auditLog;
    }

    // ---------------------------------------------------------------
    // Slot generation - the single source of truth for "what slots exist"
    // ---------------------------------------------------------------

    private record GeneratedSlot(OffsetDateTime start, OffsetDateTime end) { }

    private List<GeneratedSlot> generateDaySlots(UUID doctorId, LocalDate date) {
        ZoneId zone = ZoneId.systemDefault();
        // DB convention (V4): 0 = Sunday .. 6 = Saturday. Java's DayOfWeek is
        // 1 = Monday .. 7 = Sunday, so SUNDAY(7) % 7 = 0 and the rest line up.
        int dayOfWeek = date.getDayOfWeek().getValue() % 7;
        List<DoctorAvailability> windows = availabilities.findAllByDoctor_IdAndDayOfWeekAndActiveTrue(doctorId, dayOfWeek);

        List<GeneratedSlot> slots = new ArrayList<>();
        for (DoctorAvailability window : windows) {
            int rangeMinutes = window.getSlotRangeMinutes();
            // No restriction on end vs. start time (per explicit user request) -
            // end_time <= start_time means the window runs past midnight into the
            // next day (e.g. a 10 PM - 6 AM night shift). Walk the window in
            // total minutes-from-start so LocalTime's same-day comparison never
            // cuts the loop short, then split each generated instant across the
            // calendar day boundary as needed.
            int startMinutes = window.getStartTime().toSecondOfDay() / 60;
            int windowMinutes = window.getEndTime().toSecondOfDay() / 60 - startMinutes;
            if (windowMinutes <= 0) windowMinutes += 1440;

            for (int offset = 0; offset + rangeMinutes <= windowMinutes; offset += rangeMinutes) {
                LocalTime candidate = LocalTime.ofSecondOfDay(((startMinutes + offset) % 1440) * 60L);
                LocalDate slotDate = startMinutes + offset >= 1440 ? date.plusDays(1) : date;
                OffsetDateTime start = slotDate.atTime(candidate).atZone(zone).toOffsetDateTime();
                slots.add(new GeneratedSlot(start, start.plusMinutes(rangeMinutes)));
            }
        }
        slots.sort(Comparator.comparing(GeneratedSlot::start));
        return slots;
    }

    /**
     * Parses Doctor.reserveSerials ("6,10,16") into the set of 1-based slot
     * positions blocked from booking - see V13__doctor_profile_fields.sql.
     * Positions are stable day to day because generateDaySlots() is a pure
     * function of the schedule, not of what's been booked.
     */
    private Set<Integer> reservedPositions(Doctor doctor) {
        return reservedPositions(doctor.getReserveSerials());
    }

    private Set<Integer> reservedPositions(String raw) {
        if (raw == null || raw.isBlank()) return Set.of();
        Set<Integer> positions = new HashSet<>();
        for (String token : raw.split(",")) {
            try {
                positions.add(Integer.parseInt(token.trim()));
            } catch (NumberFormatException ignored) {
                // defensive - normalizeReserveSerials() already keeps this clean
            }
        }
        return positions;
    }

    private static final Set<String> HOLDING_STATUSES = Set.of("booked", "confirmed", "pending");

    // "booked", "confirmed" and "pending" all hold their slot (see the DB's
    // ex_appointments_doctor_overlap constraint, V14/V17) - everything
    // reading "what's occupying this day" needs to agree with what the DB
    // will actually let a second booking collide with.
    private List<Appointment> bookedOn(UUID doctorId, LocalDate date) {
        ZoneId zone = ZoneId.systemDefault();
        OffsetDateTime dayStart = date.atStartOfDay(zone).toOffsetDateTime();
        OffsetDateTime dayEnd = date.plusDays(1).atStartOfDay(zone).toOffsetDateTime();
        return appointments.findAllByDoctor_IdAndStatusInAndSlotStartGreaterThanEqualAndSlotStartLessThan(
                doctorId, HOLDING_STATUSES, dayStart, dayEnd);
    }

    // ---------------------------------------------------------------
    // Booking screen
    // ---------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<OffsetDateTime> availableSlots(UUID doctorId, LocalDate date) {
        List<GeneratedSlot> daySlots = generateDaySlots(doctorId, date);
        if (daySlots.isEmpty()) return List.of();
        Doctor doctor = doctorService.requireById(doctorId);
        Set<Integer> reserved = reservedPositions(doctor);
        // Keyed by Instant, not OffsetDateTime - OffsetDateTime.equals()
        // (what HashSet/HashMap use) is offset-sensitive, not just
        // instant-sensitive. hibernate.jdbc.time_zone=UTC (application.yml)
        // normalizes timestamps read back from the DB to a UTC offset, while
        // GeneratedSlot.start() below is built using the server's local
        // ZoneId.systemDefault() - same instant, different offset, so a
        // direct OffsetDateTime-keyed lookup silently misses even though the
        // row is really there. Instant.equals() only ever compares the
        // instant, so it's immune to this.
        Set<Instant> bookedStarts = bookedOn(doctorId, date).stream()
                .map(a -> a.getSlotStart().toInstant()).collect(Collectors.toSet());
        List<OffsetDateTime> result = new ArrayList<>();
        for (int i = 0; i < daySlots.size(); i++) {
            if (reserved.contains(i + 1)) continue;
            OffsetDateTime start = daySlots.get(i).start();
            if (!bookedStarts.contains(start.toInstant())) result.add(start);
        }
        return result;
    }

    @Transactional(readOnly = true)
    public Set<UUID> doctorsWithAvailableSlots(Collection<UUID> candidateDoctorIds, LocalDate date) {
        Set<UUID> result = new HashSet<>();
        for (UUID doctorId : candidateDoctorIds) {
            if (!availableSlots(doctorId, date).isEmpty()) {
                result.add(doctorId);
            }
        }
        return result;
    }

    @Transactional
    public AppointmentSummary book(AppointmentRequest req) {
        Doctor doctor = doctorService.requireById(UUID.fromString(req.doctorId()));
        if (!"active".equals(doctor.getStatus())) {
            throw new BusinessRuleException("DOCTOR_NOT_ACTIVE", "This doctor isn't currently accepting appointments.");
        }
        Patient patient = patients.findByIdAndActiveTrue(UUID.fromString(req.patientId()))
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found: " + req.patientId()));

        LocalDate date = req.slotStart().atZoneSameInstant(ZoneId.systemDefault()).toLocalDate();
        List<GeneratedSlot> daySlots = generateDaySlots(doctor.getId(), date);
        GeneratedSlot slot = daySlots.stream().filter(s -> s.start().isEqual(req.slotStart())).findFirst()
                .orElseThrow(() -> new BusinessRuleException("INVALID_SLOT",
                        "That's not a valid slot for this doctor on this date - the schedule may have changed. Refresh and pick again."));

        if (reservedPositions(doctor).contains(daySlots.indexOf(slot) + 1)) {
            throw new BusinessRuleException("SLOT_RESERVED", "This slot is reserved and can't be booked.");
        }

        // Friendlier than letting the DB's ex_appointments_doctor_overlap
        // constraint be the first thing that catches a double-booking - this
        // is the common case (two receptionists grab the same slot) rather
        // than an edge case, so it's worth a purpose-built message.
        if (appointments.existsOverlapping(doctor.getId(), slot.start(), slot.end())) {
            throw new BusinessRuleException("SLOT_TAKEN", "That slot was just booked by someone else - pick another.");
        }

        Appointment appointment = new Appointment(patient.getId(), doctor, slot.start(), slot.end());
        if (req.status() != null && !req.status().isBlank()) {
            appointment.setStatus(req.status());
        }
        appointment.setAppId(numberGenerator.generate());
        Appointment saved = appointments.save(appointment);
        String detail = DiffBuilder.start()
                .entered("Doctor", doctor.getEmployee().getFullName())
                .entered("Slot", slot.start())
                .entered("Status", saved.getStatus())
                .build();
        auditLog.recordForPatient("Appointments", "Appointment Booked", detail, patient.getId(), patient.getPatientNumber());
        return toSummary(saved, patient);
    }

    /**
     * Backs the booking modal's Status dropdown (Booked/Pending/Cancelled/...)
     * and the slot card's delete/cancel action (which just calls this with
     * "cancelled" - the overlap-prevention constraint only covers
     * booked/pending, so cancelling immediately frees the slot).
     */
    @Transactional
    public AppointmentSummary setStatus(UUID appointmentId, String status) {
        Appointment appointment = appointments.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found: " + appointmentId));
        String oldStatus = appointment.getStatus();
        appointment.setStatus(status);
        Patient patient = patients.findByIdAndActiveTrue(appointment.getPatientId()).orElse(null);
        Appointment saved = appointments.save(appointment);
        String detail = DiffBuilder.start().changed("Status", oldStatus, status).build();
        auditLog.recordForPatient("Appointments", "Appointment Edited", detail,
                appointment.getPatientId(), patient != null ? patient.getPatientNumber() : null);
        return toSummary(saved, patient);
    }

    /**
     * Backs the booking modal's "Appointment ID -> Fetch" field (and the
     * Registration screen's own App.Id/Fetch): pulls the linked patient's
     * info by the friendly integer app_id (V15) - not the internal UUID,
     * since that's what's shown on the card/slip and what staff actually type.
     */
    @Transactional(readOnly = true)
    public PatientDetail patientInfoForAppId(Long appId) {
        Appointment appointment = appointments.findByAppId(appId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found: " + appId));
        Patient patient = patients.findByIdAndActiveTrue(appointment.getPatientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found for this appointment"));
        return PatientDetail.of(patient);
    }

    // ---------------------------------------------------------------
    // Daily Summary sheet (also the richer data source the booking grid
    // uses to show booked-vs-free without a second round trip)
    // ---------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<DailySlotSummary> dailySummary(UUID doctorId, LocalDate date) {
        Doctor doctor = doctorService.requireById(doctorId);
        Set<Integer> reserved = reservedPositions(doctor);
        List<GeneratedSlot> daySlots = generateDaySlots(doctorId, date);
        // Instant-keyed for the same reason as availableSlots() above - an
        // OffsetDateTime-keyed map would silently fail to match a real,
        // just-booked appointment whenever its DB-read offset (UTC, per
        // hibernate.jdbc.time_zone) differs from the freshly-generated
        // slot's local-zone offset, even though both represent the same instant.
        Map<Instant, Appointment> byStart = bookedOn(doctorId, date).stream()
                .collect(Collectors.toMap(a -> a.getSlotStart().toInstant(), Function.identity(), (a, b) -> a));

        List<DailySlotSummary> rows = new ArrayList<>();
        int position = 0;
        for (GeneratedSlot slot : daySlots) {
            position++;
            Appointment booked = byStart.get(slot.start().toInstant());
            if (booked == null) {
                boolean isReserved = reserved.contains(position);
                rows.add(new DailySlotSummary(null, slot.start(), slot.end(), null, null, null, null,
                        isReserved ? "reserved" : null, null, isReserved));
                continue;
            }
            Patient patient = patients.findByIdAndActiveTrue(booked.getPatientId()).orElse(null);
            rows.add(new DailySlotSummary(
                    booked.getAppId(), slot.start(), slot.end(), booked.getId(),
                    patient != null ? patient.getPatientNumber() : null,
                    patient != null ? patient.getFullName() : "(patient no longer active)",
                    patient != null ? patient.getMobile() : null,
                    booked.getStatus(),
                    booked.isConfirmed(),
                    false
            ));
        }
        return rows;
    }

    @Transactional
    public AppointmentSummary setConfirmed(UUID appointmentId, boolean confirmed) {
        Appointment appointment = appointments.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found: " + appointmentId));
        boolean oldConfirmed = appointment.isConfirmed();
        appointment.setConfirmed(confirmed);
        Patient patient = patients.findByIdAndActiveTrue(appointment.getPatientId()).orElse(null);
        Appointment saved = appointments.save(appointment);
        String detail = DiffBuilder.start().changed("Confirmed", oldConfirmed, confirmed).build();
        auditLog.recordForPatient("Appointments", "Appointment Edited", detail,
                appointment.getPatientId(), patient != null ? patient.getPatientNumber() : null);
        return toSummary(saved, patient);
    }

    // ---------------------------------------------------------------
    // Appointment list (per-day booking view) / Appointment Report
    // ---------------------------------------------------------------

    /**
     * date is a single-day convenience for the booking screen's "appointments
     * today" table; from/to is the Report screen's date range. If both are
     * omitted, every appointment matching the other filters is returned.
     */
    @Transactional(readOnly = true)
    public List<AppointmentSummary> search(UUID doctorId, UUID departmentId, String specialty,
                                            String patientName, String patientRegNo, String token,
                                            String status, LocalDate date, LocalDate from, LocalDate to) {
        Collection<UUID> patientIds = null;
        if (isPresent(patientName) || isPresent(patientRegNo)) {
            var patientSpec = PatientSpecifications.matching(null, null, blankToNull(patientRegNo),
                    blankToNull(patientName), null, null, null, null, null);
            patientIds = patients.findAll(patientSpec).stream().map(Patient::getId).toList();
        }

        LocalDate effectiveFrom = date != null ? date : from;
        LocalDate effectiveTo = date != null ? date : to;

        var spec = AppointmentSpecifications.matching(doctorId, departmentId, blankToNull(specialty),
                patientIds, blankToNull(token), blankToNull(status), effectiveFrom, effectiveTo);
        return appointments.findAll(spec, Sort.by(Sort.Direction.ASC, "slotStart")).stream()
                .map(a -> toSummary(a, patients.findByIdAndActiveTrue(a.getPatientId()).orElse(null)))
                .toList();
    }

    // ---------------------------------------------------------------
    // Schedule Summary report
    // ---------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<DoctorScheduleSummary> scheduleSummary(LocalDate date, UUID doctorId) {
        List<DoctorSummary> targets = doctorId != null
                ? List.of(DoctorSummary.of(doctorService.requireById(doctorId)))
                : doctorService.list();

        return targets.stream().map(d -> {
            List<GeneratedSlot> daySlots = generateDaySlots(d.id(), date);
            // Instant-based, same reason as availableSlots()/dailySummary() above.
            Set<Instant> starts = daySlots.stream().map(s -> s.start().toInstant()).collect(Collectors.toSet());
            long booked = bookedOn(d.id(), date).stream().filter(a -> starts.contains(a.getSlotStart().toInstant())).count();
            int reserved = reservedPositions(d.reserveSerials()).size();
            int available = daySlots.size() - (int) booked - reserved;
            return new DoctorScheduleSummary(d.id(), d.fullName(), daySlots.size(), (int) booked, reserved, Math.max(0, available));
        }).toList();
    }

    // ---------------------------------------------------------------

    private AppointmentSummary toSummary(Appointment a, Patient patient) {
        return new AppointmentSummary(
                a.getId(),
                a.getPatientId(),
                patient != null ? patient.getFullName() : "(patient no longer active)",
                patient != null ? patient.getPatientNumber() : null,
                patient != null ? patient.getMobile() : null,
                a.getDoctor().getId(),
                a.getDoctor().getEmployee().getFullName(),
                a.getSlotStart(),
                a.getSlotEnd(),
                a.getStatus(),
                a.getTokenNo(),
                a.isConfirmed(),
                a.getAppId()
        );
    }

    private boolean isPresent(String s) {
        return s != null && !s.isBlank();
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s;
    }
}
