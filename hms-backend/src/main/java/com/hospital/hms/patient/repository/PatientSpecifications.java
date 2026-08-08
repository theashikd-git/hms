// File: hms-backend/src/main/java/com/hospital/hms/patient/repository/PatientSpecifications.java
package com.hospital.hms.patient.repository;

import com.hospital.hms.patient.entity.Patient;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Builds the Search Patient screen's query as a dynamic Specification instead
 * of one JPQL string with "(:param IS NULL OR ...)" guards for every optional
 * filter. That guard pattern kept hitting Postgres's parameter-type
 * resolution: a bind parameter whose only local context is "x IS NULL" can't
 * be typed at all ("could not determine data type of parameter $1"), and an
 * earlier attempt routing patterns through JPQL CONCAT hit a related failure
 * ("function lower(bytea) does not exist") for the same underlying reason -
 * Postgres resolves each parameter's type from the SQL text at prepare time,
 * before any value exists. A Specification sidesteps all of this: a filter
 * that isn't supplied is simply never added to the query, so there's no
 * untyped parameter for Postgres to choke on in the first place.
 */
public final class PatientSpecifications {

    private PatientSpecifications() { }

    public static Specification<Patient> matching(OffsetDateTime from, OffsetDateTime to, String patientNumber,
                                                    String name, String gender, String religion, String mobile,
                                                    String address, LocalDate dateOfBirth) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(root.get("active")));

            if (from != null) predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), from));
            if (to != null) predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), to));
            if (patientNumber != null) predicates.add(cb.equal(root.get("patientNumber"), patientNumber));
            if (gender != null) predicates.add(cb.equal(root.get("gender"), gender));
            if (religion != null) predicates.add(cb.equal(root.get("religion"), religion));
            if (dateOfBirth != null) predicates.add(cb.equal(root.get("dateOfBirth"), dateOfBirth));

            if (name != null) {
                predicates.add(cb.like(cb.lower(root.get("fullName")), likePattern(name)));
            }
            if (mobile != null) {
                predicates.add(cb.like(root.get("mobile"), likePattern(mobile)));
            }
            if (address != null) {
                String pattern = likePattern(address);
                Expression<String> postOffice = cb.lower(cb.coalesce(root.<String>get("postOffice"), ""));
                Expression<String> area = cb.lower(cb.coalesce(root.<String>get("area"), ""));
                Expression<String> upazila = cb.lower(cb.coalesce(root.<String>get("upazila"), ""));
                Expression<String> district = cb.lower(cb.coalesce(root.<String>get("district"), ""));
                predicates.add(cb.or(
                        cb.like(postOffice, pattern),
                        cb.like(area, pattern),
                        cb.like(upazila, pattern),
                        cb.like(district, pattern)
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static String likePattern(String value) {
        return "%" + value.toLowerCase() + "%";
    }
}
