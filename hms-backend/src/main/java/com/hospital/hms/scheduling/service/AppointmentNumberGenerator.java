// File: hms-backend/src/main/java/com/hospital/hms/scheduling/service/AppointmentNumberGenerator.java
package com.hospital.hms.scheduling.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Component;

/**
 * Generates the plain sequential Appointment App.Id (1, 2, 3...) from
 * scheduling.appointment_app_id_seq (V15) - same real-DB-sequence approach as
 * DoctorNumberGenerator. Globally unique across the whole appointments table
 * (not per-doctor, not per-day, not letter-prefixed) - replaces the old
 * serialFor()/initialOf() letter-prefixed scheme entirely.
 */
@Component
public class AppointmentNumberGenerator {

    @PersistenceContext
    private EntityManager entityManager;

    public long generate() {
        return ((Number) entityManager
                .createNativeQuery("SELECT nextval('scheduling.appointment_app_id_seq')")
                .getSingleResult()).longValue();
    }
}
