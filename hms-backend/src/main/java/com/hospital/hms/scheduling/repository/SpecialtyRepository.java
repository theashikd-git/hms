// File: hms-backend/src/main/java/com/hospital/hms/scheduling/repository/SpecialtyRepository.java
package com.hospital.hms.scheduling.repository;

import com.hospital.hms.scheduling.entity.Specialty;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface SpecialtyRepository extends JpaRepository<Specialty, UUID> {

    Optional<Specialty> findByNameIgnoreCaseAndActiveTrue(String name);
}
