// File: hms-backend/src/main/java/com/hospital/hms/scheduling/service/DoctorNumberGenerator.java
package com.hospital.hms.scheduling.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Component;

/**
 * Generates the plain sequential Doctor Id (1, 2, 3...) from
 * scheduling.doctor_number_seq (V14) - a real DB sequence rather than the
 * count()+retry approach PatientNumberGenerator uses, since doctor creation
 * is low-volume and admin-only (no meaningful concurrency to guard against).
 */
@Component
public class DoctorNumberGenerator {

    @PersistenceContext
    private EntityManager entityManager;

    public long generate() {
        return ((Number) entityManager
                .createNativeQuery("SELECT nextval('scheduling.doctor_number_seq')")
                .getSingleResult()).longValue();
    }
}
