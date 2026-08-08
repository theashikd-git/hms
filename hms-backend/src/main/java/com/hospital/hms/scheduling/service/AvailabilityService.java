// File: hms-backend/src/main/java/com/hospital/hms/scheduling/service/AvailabilityService.java
package com.hospital.hms.scheduling.service;

import com.hospital.hms.scheduling.dto.AvailabilityRequest;
import com.hospital.hms.scheduling.dto.AvailabilitySummary;
import com.hospital.hms.scheduling.dto.AvailabilityUpdateRequest;
import com.hospital.hms.scheduling.entity.Doctor;
import com.hospital.hms.scheduling.entity.DoctorAvailability;
import com.hospital.hms.scheduling.repository.DoctorAvailabilityRepository;
import com.hospital.hms.shared.exception.BusinessRuleException;
import com.hospital.hms.shared.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

/**
 * Doctor Setup screen: weekly recurring availability windows a doctor can be
 * booked in. Per explicit user request there's no restriction on the time
 * range itself - end_time <= start_time is allowed and represents a window
 * that runs past midnight into the next day (e.g. a 10 PM - 6 AM night
 * shift), rather than being rejected. Overlap for the same doctor/day is
 * enforced by the DB (ex_doctor_availability_overlap, V27 - which accounts
 * for that overnight wrap) - a conflicting window surfaces as a normal 409
 * via GlobalExceptionHandler.
 */
@Service
public class AvailabilityService {

    /** DB convention (V4): 0 = Sunday .. 6 = Saturday. Friday = 5. */
    private static final int FRIDAY = 5;

    private final DoctorAvailabilityRepository availabilities;
    private final DoctorService doctorService;

    public AvailabilityService(DoctorAvailabilityRepository availabilities, DoctorService doctorService) {
        this.availabilities = availabilities;
        this.doctorService = doctorService;
    }

    @Transactional(readOnly = true)
    public List<AvailabilitySummary> list(UUID doctorId) {
        List<DoctorAvailability> rows = doctorId != null
                ? availabilities.findAllByDoctor_IdOrderByDayOfWeekAscStartTimeAsc(doctorId)
                : availabilities.findAllByActiveTrueOrderByDayOfWeekAscStartTimeAsc();
        return rows.stream().map(AvailabilitySummary::of).toList();
    }

    /**
     * When req.applyToAllDaysExceptFriday() is set, creates the same
     * start/end/slotRange window for every day except Friday in one go (the
     * Doctor Setup "All Days Except Friday" checkbox) - otherwise creates
     * just the one day requested.
     */
    @Transactional
    public List<AvailabilitySummary> create(AvailabilityRequest req) {
        Doctor doctor = doctorService.requireById(UUID.fromString(req.doctorId()));

        List<Integer> days = req.applyToAllDaysExceptFriday()
                ? IntStream.rangeClosed(0, 6).boxed().filter(d -> d != FRIDAY).toList()
                : List.of(requireDayOfWeek(req.dayOfWeek()));

        return days.stream()
                .map(day -> availabilities.save(new DoctorAvailability(doctor, day, req.startTime(), req.endTime(), req.slotRangeMinutes())))
                .map(AvailabilitySummary::of)
                .toList();
    }

    @Transactional
    public AvailabilitySummary update(UUID id, AvailabilityUpdateRequest req) {
        DoctorAvailability availability = requireById(id);
        availability.setDayOfWeek(requireDayOfWeek(req.dayOfWeek()));
        availability.setStartTime(req.startTime());
        availability.setEndTime(req.endTime());
        availability.setSlotRangeMinutes(req.slotRangeMinutes());
        return AvailabilitySummary.of(availabilities.save(availability));
    }

    @Transactional
    public AvailabilitySummary setActive(UUID id, boolean active) {
        DoctorAvailability availability = requireById(id);
        availability.setActive(active);
        return AvailabilitySummary.of(availabilities.save(availability));
    }

    @Transactional
    public void delete(UUID id) {
        availabilities.delete(requireById(id));
    }

    private DoctorAvailability requireById(UUID id) {
        return availabilities.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Schedule not found: " + id));
    }

    private int requireDayOfWeek(Integer dayOfWeek) {
        if (dayOfWeek == null || dayOfWeek < 0 || dayOfWeek > 6) {
            throw new BusinessRuleException("INVALID_DAY_OF_WEEK", "Day of week must be between 0 (Sunday) and 6 (Saturday).");
        }
        return dayOfWeek;
    }
}
