// File: hms-backend/src/main/java/com/hospital/hms/workforce/service/DepartmentNumberGenerator.java
package com.hospital.hms.workforce.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Component;

/**
 * Generates the plain sequential Department Id (1, 2, 3...) from
 * workforce.department_number_seq (V30) - same pattern as scheduling's
 * DoctorNumberGenerator.
 */
@Component
public class DepartmentNumberGenerator {

    @PersistenceContext
    private EntityManager entityManager;

    public long generate() {
        return ((Number) entityManager
                .createNativeQuery("SELECT nextval('workforce.department_number_seq')")
                .getSingleResult()).longValue();
    }
}
