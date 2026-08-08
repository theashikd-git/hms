// File: hms-backend/src/main/java/com/hospital/hms/billing/repository/MarketerRepository.java
package com.hospital.hms.billing.repository;

import com.hospital.hms.billing.entity.Marketer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MarketerRepository extends JpaRepository<Marketer, UUID> {
    List<Marketer> findAllByActiveTrueOrderByName();
    boolean existsByNameIgnoreCaseAndActiveTrue(String name);
    Optional<Marketer> findByIdAndActiveTrue(UUID id);
}
