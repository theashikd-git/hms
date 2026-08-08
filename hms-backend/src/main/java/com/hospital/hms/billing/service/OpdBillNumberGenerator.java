// File: hms-backend/src/main/java/com/hospital/hms/billing/service/OpdBillNumberGenerator.java
package com.hospital.hms.billing.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Component;

/**
 * Generates the plain sequential OPD Bill No. (1, 2, 3...) from
 * billing.bill_no_seq (V18) - same real-DB-sequence pattern as
 * AppointmentNumberGenerator/DoctorNumberGenerator.
 */
@Component
public class OpdBillNumberGenerator {

    @PersistenceContext
    private EntityManager entityManager;

    public long generate() {
        return ((Number) entityManager
                .createNativeQuery("SELECT nextval('billing.bill_no_seq')")
                .getSingleResult()).longValue();
    }
}
