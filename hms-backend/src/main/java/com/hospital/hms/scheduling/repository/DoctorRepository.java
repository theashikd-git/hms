// File: hms-backend/src/main/java/com/hospital/hms/scheduling/repository/DoctorRepository.java
package com.hospital.hms.scheduling.repository;

import com.hospital.hms.scheduling.entity.Doctor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DoctorRepository extends JpaRepository<Doctor, UUID>, JpaSpecificationExecutor<Doctor> {

    // Ascending by the plain sequential Id (doctorNumber, V14) - Admin > Doctors' list order.
    @EntityGraph(attributePaths = {"employee", "employee.department", "specialty"})
    List<Doctor> findAllByActiveTrueOrderByDoctorNumberAsc();

    @EntityGraph(attributePaths = {"employee", "employee.department", "specialty"})
    Optional<Doctor> findByIdAndActiveTrue(UUID id);

    // Overridden purely to attach the entity graph - the Search screen's
    // filtered list otherwise N+1's on employee/department/specialty.
    @EntityGraph(attributePaths = {"employee", "employee.department", "specialty"})
    List<Doctor> findAll(Specification<Doctor> spec, Sort sort);
}
