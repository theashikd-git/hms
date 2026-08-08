// File: hms-backend/src/main/java/com/hospital/hms/scheduling/repository/DoctorSpecifications.java
package com.hospital.hms.scheduling.repository;

import com.hospital.hms.scheduling.entity.Doctor;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/** Backs the Doctors screen's search filters (Name / Dept. / Desig. / Speciality). */
public final class DoctorSpecifications {

    private DoctorSpecifications() { }

    public static Specification<Doctor> matching(String name, UUID departmentId, String designation, String specialty) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(root.get("active")));

            if (name != null) {
                predicates.add(cb.like(cb.lower(root.get("employee").get("fullName")), likePattern(name)));
            }
            if (departmentId != null) {
                predicates.add(cb.equal(root.get("employee").get("department").get("id"), departmentId));
            }
            if (designation != null) {
                predicates.add(cb.like(cb.lower(root.get("designation")), likePattern(designation)));
            }
            if (specialty != null) {
                predicates.add(cb.like(cb.lower(root.get("specialty").get("name")), likePattern(specialty)));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static String likePattern(String value) {
        return "%" + value.toLowerCase() + "%";
    }
}
