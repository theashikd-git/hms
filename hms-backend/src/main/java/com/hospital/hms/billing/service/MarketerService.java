// File: hms-backend/src/main/java/com/hospital/hms/billing/service/MarketerService.java
package com.hospital.hms.billing.service;

import com.hospital.hms.audit.service.AuditLogService;
import com.hospital.hms.audit.util.DiffBuilder;
import com.hospital.hms.billing.dto.MarketerRequest;
import com.hospital.hms.billing.dto.MarketerSummary;
import com.hospital.hms.billing.entity.Marketer;
import com.hospital.hms.billing.repository.MarketerRepository;
import com.hospital.hms.shared.exception.BusinessRuleException;
import com.hospital.hms.shared.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class MarketerService {

    private final MarketerRepository marketers;
    private final AuditLogService auditLog;

    public MarketerService(MarketerRepository marketers, AuditLogService auditLog) {
        this.marketers = marketers;
        this.auditLog = auditLog;
    }

    @Transactional(readOnly = true)
    public List<MarketerSummary> list() {
        return marketers.findAllByActiveTrueOrderByName().stream().map(MarketerSummary::of).toList();
    }

    @Transactional
    public MarketerSummary create(MarketerRequest req) {
        if (marketers.existsByNameIgnoreCaseAndActiveTrue(req.name())) {
            throw new BusinessRuleException("DUPLICATE_MARKETER", "A marketer with this name already exists.");
        }
        Marketer saved = marketers.save(new Marketer(req.name()));
        auditLog.record("Admin", "Marketer Created", DiffBuilder.start().entered("Name", req.name()).build());
        return MarketerSummary.of(saved);
    }

    /** Used by OpdBillService when a bill records a referral source. */
    @Transactional(readOnly = true)
    public Marketer requireById(UUID id) {
        return marketers.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Marketer not found: " + id));
    }
}
