// File: hms-backend/src/main/java/com/hospital/hms/patient/repository/PatientRepository.java
package com.hospital.hms.patient.repository;

import com.hospital.hms.patient.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Search Patient is backed by {@link PatientSpecifications} + the inherited
 * {@code findAll(Specification, Sort)} rather than a hand-written @Query -
 * see the note on PatientSpecifications for why (Postgres bind-parameter
 * type resolution kept breaking the "(:param IS NULL OR ...)" JPQL pattern).
 * findAllByContactNumber below is fine as a plain @Query since :contact is a
 * single required parameter always used in real comparisons - it's the
 * "(:param IS NULL OR ...)" *optional-filter* shape that broke, not JPQL in general.
 */
public interface PatientRepository extends JpaRepository<Patient, UUID>, JpaSpecificationExecutor<Patient> {

    Optional<Patient> findByIdAndActiveTrue(UUID id);

    boolean existsByNationalIdAndActiveTrue(String nationalId);

    /**
     * Backs the Appointment Booking modal's Contact-field auto-search: the
     * number typed might be the patient's own mobile, or a guardian's/family
     * member's number reused for several registrations (contactPersonPhone).
     */
    @Query("SELECT p FROM Patient p WHERE p.active = true AND (p.mobile = :contact OR p.contactPersonPhone = :contact)")
    List<Patient> findAllByContactNumber(@Param("contact") String contact);
}