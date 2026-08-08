// File: hms-backend/src/main/java/com/hospital/hms/scheduling/repository/AppointmentRepository.java
package com.hospital.hms.scheduling.repository;

import com.hospital.hms.scheduling.entity.Appointment;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * List/search goes through AppointmentSpecifications + the inherited
 * findAll(Specification, Sort) - see the note there (and on
 * PatientSpecifications) for why: JPQL "(:param IS NULL OR ...)" guards
 * repeatedly broke on Postgres parameter-type resolution for the Patient
 * search screen, so optional-filter search is done as Specifications
 * everywhere from here on.
 *
 * The two queries below are NOT optional-filter search - every parameter is
 * always supplied and used in a real comparison, so there's no "IS NULL"
 * ambiguity for Postgres to choke on.
 */
public interface AppointmentRepository extends JpaRepository<Appointment, UUID>, JpaSpecificationExecutor<Appointment> {

    // "booked" and "pending" both hold the slot (the DB's
    // ex_appointments_doctor_overlap constraint - V14 - protects the same
    // two statuses); completed/cancelled/no_show free it up.
    @Query("""
        SELECT COUNT(a) > 0 FROM Appointment a
        WHERE a.doctor.id = :doctorId
          AND a.status IN ('booked', 'pending')
          AND a.slotStart < :slotEnd
          AND a.slotEnd > :slotStart
        """)
    boolean existsOverlapping(@Param("doctorId") UUID doctorId,
                              @Param("slotStart") OffsetDateTime slotStart,
                              @Param("slotEnd") OffsetDateTime slotEnd);

    @EntityGraph(attributePaths = {"doctor", "doctor.employee"})
    List<Appointment> findAllByDoctor_IdAndStatusInAndSlotStartGreaterThanEqualAndSlotStartLessThan(
            UUID doctorId, Collection<String> statuses, OffsetDateTime fromInclusive, OffsetDateTime toExclusive);

    @EntityGraph(attributePaths = {"doctor", "doctor.employee"})
    List<Appointment> findAll(Specification<Appointment> spec, Sort sort);

    // Backs the booking modal's "Appointment ID -> Fetch" lookup by the
    // friendly integer app_id (V15) rather than the internal UUID.
    Optional<Appointment> findByAppId(Long appId);
}
