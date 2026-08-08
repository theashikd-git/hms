// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/service/TestNumberGenerator.java
package com.hospital.hms.diagnostics.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Component;

/**
 * Generates the plain sequential Test Id (1, 2, 3...) from
 * diagnostics.test_number_seq (V30) - same pattern as scheduling's
 * DoctorNumberGenerator.
 */
@Component
public class TestNumberGenerator {

    @PersistenceContext
    private EntityManager entityManager;

    public long generate() {
        return ((Number) entityManager
                .createNativeQuery("SELECT nextval('diagnostics.test_number_seq')")
                .getSingleResult()).longValue();
    }
}
