// File: hms-backend/src/main/java/com/hospital/hms/workforce/repository/EmployeeRepository.java
package com.hospital.hms.workforce.repository;

import com.hospital.hms.workforce.entity.Employee;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface EmployeeRepository extends JpaRepository<Employee, UUID> {
}
