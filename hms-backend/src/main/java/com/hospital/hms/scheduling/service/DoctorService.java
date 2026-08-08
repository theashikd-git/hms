// File: hms-backend/src/main/java/com/hospital/hms/scheduling/service/DoctorService.java
package com.hospital.hms.scheduling.service;

import com.hospital.hms.audit.service.AuditLogService;
import com.hospital.hms.audit.util.DiffBuilder;
import com.hospital.hms.scheduling.dto.DoctorRequest;
import com.hospital.hms.scheduling.dto.DoctorSummary;
import com.hospital.hms.scheduling.entity.Doctor;
import com.hospital.hms.scheduling.entity.Specialty;
import com.hospital.hms.scheduling.repository.DoctorRepository;
import com.hospital.hms.scheduling.repository.DoctorSpecifications;
import com.hospital.hms.scheduling.repository.SpecialtyRepository;
import com.hospital.hms.shared.exception.ResourceNotFoundException;
import com.hospital.hms.workforce.entity.Department;
import com.hospital.hms.workforce.entity.Employee;
import com.hospital.hms.workforce.repository.EmployeeRepository;
import com.hospital.hms.workforce.service.DepartmentService;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * Admin > Doctors. There's no separate "Employees" screen (see note on
 * workforce.Employee) - creating a doctor here transparently creates the
 * underlying workforce.employees row too, and finds-or-creates a Specialty
 * from the free-text specialty name, so Admin only ever deals with one
 * concept: "Doctor".
 */
@Service
public class DoctorService {

    private final DoctorRepository doctors;
    private final EmployeeRepository employees;
    private final SpecialtyRepository specialties;
    private final DepartmentService departmentService;
    private final DoctorNumberGenerator numberGenerator;
    private final AuditLogService auditLog;

    public DoctorService(DoctorRepository doctors, EmployeeRepository employees,
                          SpecialtyRepository specialties, DepartmentService departmentService,
                          DoctorNumberGenerator numberGenerator, AuditLogService auditLog) {
        this.doctors = doctors;
        this.employees = employees;
        this.specialties = specialties;
        this.departmentService = departmentService;
        this.numberGenerator = numberGenerator;
        this.auditLog = auditLog;
    }

    @Transactional(readOnly = true)
    public List<DoctorSummary> list() {
        return doctors.findAllByActiveTrueOrderByDoctorNumberAsc().stream().map(DoctorSummary::of).toList();
    }

    /**
     * Backs the Doctors screen's Name/Dept./Desig./Speciality search
     * filters, and (via DoctorController's GET /doctors) every other
     * doctor lookup in the app (OPD/Diagnostics doctor search, Appointment
     * booking, Information module). Sorted ascending by the plain
     * sequential Id (doctorNumber) rather than alphabetically by name, so
     * Admin > Doctors' Id column is always in ascending order.
     */
    @Transactional(readOnly = true)
    public List<DoctorSummary> search(String name, UUID departmentId, String designation, String specialty) {
        var spec = DoctorSpecifications.matching(blankToNull(name), departmentId, blankToNull(designation), blankToNull(specialty));
        return doctors.findAll(spec, Sort.by(Sort.Direction.ASC, "doctorNumber")).stream()
                .map(DoctorSummary::of).toList();
    }

    @Transactional
    public DoctorSummary create(DoctorRequest req) {
        Department department = departmentService.requireById(UUID.fromString(req.departmentId()));

        // Not user-facing (Doctor list shows the employee's name, not this
        // code) - a short random code is enough to satisfy the employees
        // table's NOT NULL UNIQUE constraint.
        String employeeCode = "EMP-" + UUID.randomUUID().toString().substring(0, 8);
        Employee employee = employees.save(new Employee(employeeCode, req.fullName(), department));

        Doctor doctor = new Doctor(employee);
        doctor.setDoctorNumber(numberGenerator.generate());
        doctor.setUnit(blankToNull(req.unit()));
        doctor.setDesignation(req.designation());
        doctor.setDegree(req.degree());
        doctor.setInstitutionName(blankToNull(req.institutionName()));
        doctor.setBmdcRegNo(blankToNull(req.bmdcRegNo()));
        doctor.setContactNo(blankToNull(req.contactNo()));
        doctor.setReserveSerials(normalizeReserveSerials(req.reserveSerials()));
        doctor.setVisitingTime(blankToNull(req.visitingTime()));
        doctor.setAvailableDays(blankToNull(req.availableDays()));
        doctor.setOutdoorFee(req.outdoorFee() != null ? req.outdoorFee() : BigDecimal.ZERO);
        doctor.setIndoorFee(req.indoorFee() != null ? req.indoorFee() : BigDecimal.ZERO);
        doctor.setNote(blankToNull(req.note()));
        doctor.setPhotoBase64(blankToNull(req.photoBase64()));
        if (req.slotDurationMinutes() != null && req.slotDurationMinutes() > 0) {
            doctor.setSlotDurationMinutes(req.slotDurationMinutes());
        }
        if (req.status() != null && !req.status().isBlank()) {
            doctor.setStatus(req.status());
        }
        doctor.setSpecialty(resolveSpecialty(req.specialty()));

        Doctor saved = doctors.save(doctor);
        String detail = DiffBuilder.start()
                .entered("Name", employee.getFullName())
                .entered("Department", department.getName())
                .entered("Designation", saved.getDesignation())
                .entered("Specialty", req.specialty())
                .build();
        auditLog.record("Admin", "Doctor Created", detail);

        return DoctorSummary.of(saved);
    }

    /**
     * Admin > Doctors' Edit form - per explicit user request: "make a option
     * of Doctor can be create a doctor and edit and changes the fees".
     * Covers every field the create form does (including a name/department
     * change, which also updates the underlying Employee row), with the
     * Activity Log diff calling out fee changes specifically since that's
     * the field the user singled out.
     */
    @Transactional
    public DoctorSummary update(UUID id, DoctorRequest req) {
        Doctor doctor = requireById(id);
        Employee employee = doctor.getEmployee();
        Department department = departmentService.requireById(UUID.fromString(req.departmentId()));

        DiffBuilder diff = DiffBuilder.start()
                .changed("Name", employee.getFullName(), req.fullName())
                .changed("Department", employee.getDepartment() != null ? employee.getDepartment().getName() : null, department.getName())
                .changed("Unit", doctor.getUnit(), req.unit())
                .changed("Specialty", doctor.getSpecialty() != null ? doctor.getSpecialty().getName() : null, req.specialty())
                .changed("Designation", doctor.getDesignation(), req.designation())
                .changed("Degree", doctor.getDegree(), req.degree())
                .changed("Institution", doctor.getInstitutionName(), req.institutionName())
                .changed("BMDC Reg No", doctor.getBmdcRegNo(), req.bmdcRegNo())
                .changed("Contact No", doctor.getContactNo(), req.contactNo())
                .changed("Outdoor Fee", doctor.getOutdoorFee(), req.outdoorFee())
                .changed("Indoor Fee", doctor.getIndoorFee(), req.indoorFee())
                .changed("Status", doctor.getStatus(), req.status());

        employee.setFullName(req.fullName());
        employee.setDepartment(department);
        employees.save(employee);

        doctor.setUnit(blankToNull(req.unit()));
        doctor.setDesignation(req.designation());
        doctor.setDegree(req.degree());
        doctor.setInstitutionName(blankToNull(req.institutionName()));
        doctor.setBmdcRegNo(blankToNull(req.bmdcRegNo()));
        doctor.setContactNo(blankToNull(req.contactNo()));
        doctor.setReserveSerials(normalizeReserveSerials(req.reserveSerials()));
        doctor.setVisitingTime(blankToNull(req.visitingTime()));
        doctor.setAvailableDays(blankToNull(req.availableDays()));
        doctor.setOutdoorFee(req.outdoorFee() != null ? req.outdoorFee() : BigDecimal.ZERO);
        doctor.setIndoorFee(req.indoorFee() != null ? req.indoorFee() : BigDecimal.ZERO);
        doctor.setNote(blankToNull(req.note()));
        doctor.setPhotoBase64(blankToNull(req.photoBase64()));
        if (req.slotDurationMinutes() != null && req.slotDurationMinutes() > 0) {
            doctor.setSlotDurationMinutes(req.slotDurationMinutes());
        }
        if (req.status() != null && !req.status().isBlank()) {
            doctor.setStatus(req.status());
        }
        doctor.setSpecialty(resolveSpecialty(req.specialty()));

        Doctor saved = doctors.save(doctor);
        auditLog.record("Admin", "Doctor Edited", diff.build());
        return DoctorSummary.of(saved);
    }

    /** Keeps only digits and commas so a stray "6, 10, 16" or trailing comma can't break slot-position parsing later. */
    private String normalizeReserveSerials(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String cleaned = String.join(",", raw.split("[,\\s]+"))
                .replaceAll("[^0-9,]", "")
                .replaceAll(",{2,}", ",")
                .replaceAll("^,|,$", "");
        return cleaned.isBlank() ? null : cleaned;
    }

    /** Used by AvailabilityService/AppointmentService to look up a doctor by id. */
    @Transactional(readOnly = true)
    public Doctor requireById(UUID id) {
        return doctors.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found: " + id));
    }

    private Specialty resolveSpecialty(String name) {
        if (name == null || name.isBlank()) return null;
        return specialties.findByNameIgnoreCaseAndActiveTrue(name.trim())
                .orElseGet(() -> specialties.save(new Specialty(name.trim())));
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s;
    }
}
