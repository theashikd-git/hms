// File: hms-backend/src/main/java/com/hospital/hms/scheduling/entity/DoctorAvailability.java
package com.hospital.hms.scheduling.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.*;

import java.time.LocalTime;

@Entity
@Table(schema = "scheduling", name = "doctor_availability")
public class DoctorAvailability extends AuditableEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "doctor_id")
    private Doctor doctor;

    /** 0 (Sunday) to 6 (Saturday) - matches the DB check constraint. */
    @Column(name = "day_of_week", nullable = false)
    private int dayOfWeek;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Column(name = "slot_range_minutes", nullable = false)
    private int slotRangeMinutes = 30;

    protected DoctorAvailability() { }

    public DoctorAvailability(Doctor doctor, int dayOfWeek, LocalTime startTime, LocalTime endTime, int slotRangeMinutes) {
        this.doctor = doctor;
        this.dayOfWeek = dayOfWeek;
        this.startTime = startTime;
        this.endTime = endTime;
        this.slotRangeMinutes = slotRangeMinutes;
    }

    public Doctor getDoctor() { return doctor; }
    public int getDayOfWeek() { return dayOfWeek; }
    public void setDayOfWeek(int dayOfWeek) { this.dayOfWeek = dayOfWeek; }
    public LocalTime getStartTime() { return startTime; }
    public void setStartTime(LocalTime startTime) { this.startTime = startTime; }
    public LocalTime getEndTime() { return endTime; }
    public void setEndTime(LocalTime endTime) { this.endTime = endTime; }
    public int getSlotRangeMinutes() { return slotRangeMinutes; }
    public void setSlotRangeMinutes(int slotRangeMinutes) { this.slotRangeMinutes = slotRangeMinutes; }
}
