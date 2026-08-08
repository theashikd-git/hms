// File: hms-backend/src/main/java/com/hospital/hms/workforce/repository/DepartmentRepository.java
package com.hospital.hms.workforce.repository;

import com.hospital.hms.workforce.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DepartmentRepository extends JpaRepository<Department, UUID> {

    // Ascending by the plain sequential Id (V30) - Admin > Departments' list order.
    List<Department> findAllByActiveTrueOrderByDepartmentNumberAsc();

    Optional<Department> findByIdAndActiveTrue(UUID id);

    boolean existsByNameIgnoreCaseAndActiveTrue(String name);
}
