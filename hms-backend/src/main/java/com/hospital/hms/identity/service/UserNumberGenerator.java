// File: hms-backend/src/main/java/com/hospital/hms/identity/service/UserNumberGenerator.java
package com.hospital.hms.identity.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Component;

/**
 * Generates the plain sequential User Id (1, 2, 3...) from
 * identity.user_number_seq (V30) - same pattern as scheduling's
 * DoctorNumberGenerator: a real DB sequence rather than count()+retry, since
 * user creation is admin-only and low-volume.
 */
@Component
public class UserNumberGenerator {

    @PersistenceContext
    private EntityManager entityManager;

    public long generate() {
        return ((Number) entityManager
                .createNativeQuery("SELECT nextval('identity.user_number_seq')")
                .getSingleResult()).longValue();
    }
}
