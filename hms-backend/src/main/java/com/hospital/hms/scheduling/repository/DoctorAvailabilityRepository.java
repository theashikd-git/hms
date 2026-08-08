// File: hms-backend/src/main/java/com/hospital/hms/scheduling/repository/DoctorAvailabilityRepository.java
package com.hospital.hms.scheduling.repository;

import com.hospital.hms.scheduling.entity.DoctorAvailability;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface DoctorAvailabilityRepository extends JpaRepository<DoctorAvailability, UUID> {

    @EntityGraph(attributePaths = {"doctor", "doctor.employee"})
    List<DoctorAvailability> findAllByActiveTrueOrderByDayOfWeekAscStartTimeAsc();

    @EntityGraph(attributePaths = {"doctor", "doctor.employee"})
    List<DoctorAvailability> findAllByDoctor_IdOrderByDayOfWeekAscStartTimeAsc(UUID doctorId);

    List<DoctorAvailability> findAllByDoctor_IdAndDayOfWeekAndActiveTrue(UUID doctorId, int dayOfWeek);
}
