// File: hms-backend/src/main/java/com/hospital/hms/scheduling/repository/AppointmentSpecifications.java
package com.hospital.hms.scheduling.repository;

import com.hospital.hms.scheduling.entity.Appointment;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

/**
 * Backs both the per-day appointment list (Appointment booking screen) and
 * the Appointment Report screen (date range + department/speciality/doctor/
 * patient/token) - see PatientSpecifications for why this is a Specification
 * rather than a JPQL @Query with "(:param IS NULL OR ...)" guards.
 */
public final class AppointmentSpecifications {

    private AppointmentSpecifications() { }

    public static Specification<Appointment> matching(
            UUID doctorId, UUID departmentId, String specialty,
            Collection<UUID> patientIds, String token, String status,
            LocalDate dateFrom, LocalDate dateTo
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(root.get("active")));

            if (doctorId != null) predicates.add(cb.equal(root.get("doctor").get("id"), doctorId));
            if (departmentId != null) {
                predicates.add(cb.equal(root.get("doctor").get("employee").get("department").get("id"), departmentId));
            }
            if (specialty != null) {
                predicates.add(cb.like(cb.lower(root.get("doctor").get("specialty").get("name")), likePattern(specialty)));
            }
            if (patientIds != null) {
                // Caller passes an empty (non-null) collection when a
                // name/regNo search matched nobody - that must mean "no
                // results", not "filter not applied", so this stays an IN
                // rather than being skipped for an empty collection.
                predicates.add(root.get("patientId").in(patientIds));
            }
            // "token" is the Appointment Report's search field - matches the
            // integer app_id (V15), cast to text for a partial/LIKE match.
            if (token != null) predicates.add(cb.like(root.get("appId").as(String.class), likePattern(token)));
            if (status != null) predicates.add(cb.equal(root.get("status"), status));

            ZoneId zone = ZoneId.systemDefault();
            if (dateFrom != null) {
                OffsetDateTime start = dateFrom.atStartOfDay(zone).toOffsetDateTime();
                predicates.add(cb.greaterThanOrEqualTo(root.get("slotStart"), start));
            }
            if (dateTo != null) {
                OffsetDateTime end = dateTo.plusDays(1).atStartOfDay(zone).toOffsetDateTime();
                predicates.add(cb.lessThan(root.get("slotStart"), end));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static String likePattern(String value) {
        return "%" + value.toLowerCase() + "%";
    }
}
