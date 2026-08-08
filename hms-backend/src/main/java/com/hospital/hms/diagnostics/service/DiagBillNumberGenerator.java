// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/service/DiagBillNumberGenerator.java
package com.hospital.hms.diagnostics.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Component;

/**
 * Generates the plain sequential DIAG ID (1, 2, 3...) from
 * diagnostics.diag_id_seq (V19) - same real-DB-sequence pattern as
 * billing.OpdBillNumberGenerator/AppointmentNumberGenerator/DoctorNumberGenerator.
 */
@Component
public class DiagBillNumberGenerator {

    @PersistenceContext
    private EntityManager entityManager;

    public long generate() {
        return ((Number) entityManager
                .createNativeQuery("SELECT nextval('diagnostics.diag_id_seq')")
                .getSingleResult()).longValue();
    }
}
