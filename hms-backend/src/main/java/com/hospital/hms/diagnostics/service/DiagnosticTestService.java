// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/service/DiagnosticTestService.java
package com.hospital.hms.diagnostics.service;

import com.hospital.hms.audit.service.AuditLogService;
import com.hospital.hms.audit.util.DiffBuilder;
import com.hospital.hms.diagnostics.dto.DiagnosticTestRequest;
import com.hospital.hms.diagnostics.dto.DiagnosticTestSummary;
import com.hospital.hms.diagnostics.entity.DiagnosticTest;
import com.hospital.hms.diagnostics.repository.DiagnosticTestRepository;
import com.hospital.hms.shared.exception.BusinessRuleException;
import com.hospital.hms.shared.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class DiagnosticTestService {

    private final DiagnosticTestRepository tests;
    private final AuditLogService auditLog;
    private final TestNumberGenerator numberGenerator;

    public DiagnosticTestService(DiagnosticTestRepository tests, AuditLogService auditLog, TestNumberGenerator numberGenerator) {
        this.tests = tests;
        this.auditLog = auditLog;
        this.numberGenerator = numberGenerator;
    }

    @Transactional(readOnly = true)
    public List<DiagnosticTestSummary> list(String name) {
        List<DiagnosticTest> rows = (name == null || name.isBlank())
                ? tests.findAllByActiveTrueOrderByTestNumberAsc()
                : tests.findAllByActiveTrueAndNameContainingIgnoreCaseOrderByTestNumberAsc(name.trim());
        return rows.stream().map(DiagnosticTestSummary::of).toList();
    }

    @Transactional
    public DiagnosticTestSummary create(DiagnosticTestRequest req) {
        if (tests.existsByNameIgnoreCaseAndActiveTrue(req.name())) {
            throw new BusinessRuleException("DUPLICATE_TEST", "A test with this name already exists.");
        }
        DiagnosticTest test = new DiagnosticTest(req.name(), req.price());
        test.setTestNumber(numberGenerator.generate());
        DiagnosticTest saved = tests.save(test);
        String detail = DiffBuilder.start().entered("Name", req.name()).entered("Price", req.price()).build();
        auditLog.record("Admin", "Diagnostic Test Created", detail);
        return DiagnosticTestSummary.of(saved);
    }

    /** Used by DiagBillService when a bill line item is added. */
    @Transactional(readOnly = true)
    public DiagnosticTest requireById(UUID id) {
        return tests.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Test not found: " + id));
    }
}
