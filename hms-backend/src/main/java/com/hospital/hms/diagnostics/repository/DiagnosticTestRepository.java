// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/repository/DiagnosticTestRepository.java
package com.hospital.hms.diagnostics.repository;

import com.hospital.hms.diagnostics.entity.DiagnosticTest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DiagnosticTestRepository extends JpaRepository<DiagnosticTest, UUID> {
    // Ascending by the plain sequential Id (V30) - Admin > Tests' list order,
    // kept consistent whether or not the name search is active.
    List<DiagnosticTest> findAllByActiveTrueOrderByTestNumberAsc();
    List<DiagnosticTest> findAllByActiveTrueAndNameContainingIgnoreCaseOrderByTestNumberAsc(String name);
    boolean existsByNameIgnoreCaseAndActiveTrue(String name);
    Optional<DiagnosticTest> findByIdAndActiveTrue(UUID id);
}
