// File: hms-backend/src/main/java/com/hospital/hms/patient/service/PatientNumberGenerator.java
package com.hospital.hms.patient.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Component;

/**
 * Generates the UH ID: a plain sequence number, no "HMS-YYYY-" prefix and no
 * zero-padding (per request - was "HMS-2026-000002", now just "2"). Backed by
 * a real Postgres sequence (patient.patient_number_seq, V16) - same approach
 * as DoctorNumberGenerator/AppointmentNumberGenerator. The previous
 * "count() + 1 + random(0,2)" scheme frequently guessed an already-used
 * number (the random jitter made it easy to land on a number a prior
 * registration had already claimed, especially with a small patient table),
 * exhausting PatientService's retry loop and surfacing a raw SQL constraint
 * error to the UI. A sequence's nextval() is atomic and strictly increasing,
 * so it can't collide with itself the way the old scheme could.
 */
@Component
public class PatientNumberGenerator {

    @PersistenceContext
    private EntityManager entityManager;

    public String generate() {
        long sequence = ((Number) entityManager
                .createNativeQuery("SELECT nextval('patient.patient_number_seq')")
                .getSingleResult()).longValue();
        return String.valueOf(sequence);
    }
}