// File: hms-backend/src/main/java/com/hospital/hms/workforce/service/DepartmentService.java
package com.hospital.hms.workforce.service;

import com.hospital.hms.shared.exception.BusinessRuleException;
import com.hospital.hms.shared.exception.ResourceNotFoundException;
import com.hospital.hms.workforce.dto.DepartmentRequest;
import com.hospital.hms.workforce.dto.DepartmentSummary;
import com.hospital.hms.workforce.entity.Department;
import com.hospital.hms.workforce.repository.DepartmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class DepartmentService {

    private final DepartmentRepository departments;
    private final DepartmentNumberGenerator numberGenerator;

    public DepartmentService(DepartmentRepository departments, DepartmentNumberGenerator numberGenerator) {
        this.departments = departments;
        this.numberGenerator = numberGenerator;
    }

    @Transactional(readOnly = true)
    public List<DepartmentSummary> list() {
        return departments.findAllByActiveTrueOrderByDepartmentNumberAsc().stream().map(DepartmentSummary::of).toList();
    }

    @Transactional
    public DepartmentSummary create(DepartmentRequest req) {
        if (departments.existsByNameIgnoreCaseAndActiveTrue(req.name())) {
            throw new BusinessRuleException("DUPLICATE_DEPARTMENT", "A department with this name already exists.");
        }
        Department department = new Department(req.name());
        department.setDepartmentNumber(numberGenerator.generate());
        return DepartmentSummary.of(departments.save(department));
    }

    /** Used by DoctorService when creating a doctor's underlying employee record. */
    @Transactional(readOnly = true)
    public Department requireById(UUID id) {
        return departments.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found: " + id));
    }
}
