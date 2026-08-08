// File: hms-backend/src/main/java/com/hospital/hms/patient/service/PatientService.java
package com.hospital.hms.patient.service;

import com.hospital.hms.audit.service.AuditLogService;
import com.hospital.hms.audit.util.DiffBuilder;
import com.hospital.hms.patient.dto.PatientDetail;
import com.hospital.hms.patient.dto.PatientRequest;
import com.hospital.hms.patient.dto.PatientSummary;
import com.hospital.hms.patient.entity.Patient;
import com.hospital.hms.patient.repository.PatientRepository;
import com.hospital.hms.patient.repository.PatientSpecifications;
import com.hospital.hms.shared.exception.BusinessRuleException;
import com.hospital.hms.shared.exception.ResourceNotFoundException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class PatientService {

    private static final int MAX_NUMBER_GENERATION_ATTEMPTS = 5;

    private final PatientRepository patients;
    private final PatientNumberGenerator numberGenerator;
    private final AuditLogService auditLog;

    public PatientService(PatientRepository patients, PatientNumberGenerator numberGenerator, AuditLogService auditLog) {
        this.patients = patients;
        this.numberGenerator = numberGenerator;
        this.auditLog = auditLog;
    }

    @Transactional
    public PatientDetail register(PatientRequest req) {
        // Basic duplicate protection: an active patient with this national ID
        // already exists. (The DB's unique constraint is the final guard.)
        if (req.nationalId() != null && !req.nationalId().isBlank()
                && patients.existsByNationalIdAndActiveTrue(req.nationalId())) {
            throw new BusinessRuleException("DUPLICATE_PATIENT",
                    "A patient with this National ID is already registered.");
        }

        DataIntegrityViolationException lastConflict = null;
        for (int attempt = 0; attempt < MAX_NUMBER_GENERATION_ATTEMPTS; attempt++) {
            try {
                Patient patient = new Patient(numberGenerator.generate(), req.fullName());
                applyFields(patient, req);
                Patient saved = patients.save(patient);
                auditLog.recordForPatient("Registration", "Registration Created", entryText(saved),
                        saved.getId(), saved.getPatientNumber());
                return PatientDetail.of(saved);
            } catch (DataIntegrityViolationException ex) {
                lastConflict = ex; // patient_number collision - regenerate and retry
            }
        }
        throw lastConflict != null ? lastConflict
                : new BusinessRuleException("PATIENT_NUMBER_GENERATION_FAILED", "Could not generate a unique patient number.");
    }

    @Transactional
    public PatientDetail update(UUID id, PatientRequest req) {
        Patient patient = patients.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found: " + id));
        // Capture the diff before applyFields overwrites the old values.
        DiffBuilder diff = DiffBuilder.start()
                .changed("Name", patient.getFullName(), req.fullName())
                .changed("Date of Birth", patient.getDateOfBirth(), req.dateOfBirth())
                .changed("Gender", patient.getGender(), req.gender())
                .changed("Father's/Spouse Name", patient.getFatherSpouseName(), req.fatherSpouseName())
                .changed("Mother's Name", patient.getMotherName(), req.motherName())
                .changed("Religion", patient.getReligion(), req.religion())
                .changed("Mobile", patient.getMobile(), req.mobile())
                .changed("Email", patient.getEmail(), req.email())
                .changed("Address", patient.getAddress(), req.address())
                .changed("Referred By", patient.getReferredBy(), req.referredBy())
                .changed("Marital Status", patient.getMaritalStatus(), req.maritalStatus())
                .changed("National ID", patient.getNationalId(), req.nationalId())
                .changed("Occupation", patient.getOccupation(), req.occupation())
                .changed("Blood Group", patient.getBloodGroup(), req.bloodGroup())
                .changed("Card Type", patient.getCardType(), req.cardType())
                .changed("Card Issue Date", patient.getCardIssueDate(), req.cardIssueDate())
                .changed("Card Status", patient.getCardStatus(), req.cardStatus())
                .changed("House No", patient.getHouseNo(), req.houseNo())
                .changed("Road No", patient.getRoadNo(), req.roadNo())
                .changed("Area", patient.getArea(), req.area())
                .changed("Post Office", patient.getPostOffice(), req.postOffice())
                .changed("Police Station", patient.getPoliceStation(), req.policeStation())
                .changed("Upazila", patient.getUpazila(), req.upazila())
                .changed("District", patient.getDistrict(), req.district())
                .changed("Country", patient.getCountry(), req.country())
                .changed("Contact Person Name", patient.getContactPersonName(), req.contactPersonName())
                .changed("Contact Person Relation", patient.getContactPersonRelation(), req.contactPersonRelation())
                .changed("Contact Person Address", patient.getContactPersonAddress(), req.contactPersonAddress())
                .changed("Contact Person Phone", patient.getContactPersonPhone(), req.contactPersonPhone());
        applyFields(patient, req);
        Patient saved = patients.save(patient);
        auditLog.recordForPatient("Registration", "Registration Edited", diff.build(), saved.getId(), saved.getPatientNumber());
        return PatientDetail.of(saved);
    }

    @Transactional(readOnly = true)
    public PatientDetail get(UUID id) {
        return PatientDetail.of(patients.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found: " + id)));
    }

    @Transactional(readOnly = true)
    public List<PatientSummary> search(OffsetDateTime from, OffsetDateTime to, String patientNumber,
                                       String name, String gender, String religion, String mobile,
                                       String address, LocalDate dateOfBirth) {
        var spec = PatientSpecifications.matching(from, to, blankToNull(patientNumber), blankToNull(name),
                blankToNull(gender), blankToNull(religion), blankToNull(mobile), blankToNull(address), dateOfBirth);
        return patients.findAll(spec, Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream().map(PatientSummary::of).toList();
    }

    /** Appointment Booking modal's Contact-field auto-search - matches the patient's own mobile or a guardian's contact number. */
    @Transactional(readOnly = true)
    public List<PatientSummary> searchByContact(String contact) {
        return patients.findAllByContactNumber(contact).stream().map(PatientSummary::of).toList();
    }

    private void applyFields(Patient patient, PatientRequest req) {
        patient.setFullName(req.fullName());
        patient.setDateOfBirth(req.dateOfBirth());
        patient.setGender(req.gender());
        patient.setAgeYears(req.ageYears());
        patient.setAgeMonths(req.ageMonths());
        patient.setAgeDays(req.ageDays());
        patient.setFatherSpouseName(req.fatherSpouseName());
        patient.setMotherName(req.motherName());
        patient.setReligion(req.religion());
        patient.setMobile(req.mobile());
        patient.setEmail(req.email());
        patient.setAddress(req.address());
        patient.setReferredBy(req.referredBy());
        patient.setMaritalStatus(req.maritalStatus());
        patient.setNationalId(req.nationalId());
        patient.setOccupation(req.occupation());
        patient.setBloodGroup(req.bloodGroup());
        if (req.cardType() != null) patient.setCardType(req.cardType());
        if (req.cardIssueDate() != null) patient.setCardIssueDate(req.cardIssueDate());
        if (req.cardStatus() != null) patient.setCardStatus(req.cardStatus());
        patient.setPhotoBase64(req.photoBase64());
        patient.setHouseNo(req.houseNo());
        patient.setRoadNo(req.roadNo());
        patient.setArea(req.area());
        patient.setPostOffice(req.postOffice());
        patient.setPoliceStation(req.policeStation());
        patient.setUpazila(req.upazila());
        patient.setDistrict(req.district());
        if (req.country() != null) patient.setCountry(req.country());
        patient.setContactPersonName(req.contactPersonName());
        patient.setContactPersonRelation(req.contactPersonRelation());
        patient.setContactPersonAddress(req.contactPersonAddress());
        patient.setContactPersonPhone(req.contactPersonPhone());
        if (req.appointmentId() != null && !req.appointmentId().isBlank()) {
            patient.setAppointmentId(UUID.fromString(req.appointmentId()));
        }
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s;
    }

    /** Activity Log's "Registration Created" detail - the fields entered. */
    private String entryText(Patient p) {
        return DiffBuilder.start()
                .entered("Name", p.getFullName())
                .entered("Date of Birth", p.getDateOfBirth())
                .entered("Gender", p.getGender())
                .entered("Father's/Spouse Name", p.getFatherSpouseName())
                .entered("Mother's Name", p.getMotherName())
                .entered("Religion", p.getReligion())
                .entered("Mobile", p.getMobile())
                .entered("Email", p.getEmail())
                .entered("Address", p.getAddress())
                .entered("Referred By", p.getReferredBy())
                .entered("Marital Status", p.getMaritalStatus())
                .entered("National ID", p.getNationalId())
                .entered("Occupation", p.getOccupation())
                .entered("Blood Group", p.getBloodGroup())
                .build();
    }
}