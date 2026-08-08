// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/service/DiagRefundRequestService.java
package com.hospital.hms.diagnostics.service;

import com.hospital.hms.audit.service.AuditLogService;
import com.hospital.hms.audit.util.DiffBuilder;
import com.hospital.hms.diagnostics.dto.RefundRequestRequest;
import com.hospital.hms.diagnostics.dto.RefundRequestSummary;
import com.hospital.hms.diagnostics.entity.DiagBill;
import com.hospital.hms.diagnostics.entity.DiagRefundRequest;
import com.hospital.hms.diagnostics.repository.DiagBillRepository;
import com.hospital.hms.diagnostics.repository.DiagRefundRequestRepository;
import com.hospital.hms.patient.entity.Patient;
import com.hospital.hms.patient.repository.PatientRepository;
import com.hospital.hms.shared.exception.BusinessRuleException;
import com.hospital.hms.shared.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * Diagnostics' own multi-step refund workflow - structural mirror of
 * billing.RefundRequestService, own table (V19) so this queue is reviewed
 * by the Admin panel separately from OPD's ("Refund, Diagnostics" tab, per
 * user request). Named DiagRefundRequestService (not RefundRequestService) -
 * see DiagRefundRequest for why the plain name would collide.
 */
@Service
public class DiagRefundRequestService {

    private final DiagRefundRequestRepository refunds;
    private final DiagBillRepository bills;
    private final PatientRepository patients;
    private final AuditLogService auditLog;

    public DiagRefundRequestService(DiagRefundRequestRepository refunds, DiagBillRepository bills,
                                     PatientRepository patients, AuditLogService auditLog) {
        this.refunds = refunds;
        this.bills = bills;
        this.patients = patients;
        this.auditLog = auditLog;
    }

    @Transactional
    public RefundRequestSummary create(RefundRequestRequest req) {
        DiagBill bill = bills.findByDiagId(req.diagId())
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + req.diagId()));
        if ("refunded".equals(bill.getStatus())) {
            throw new BusinessRuleException("ALREADY_REFUNDED", "This bill has already been fully refunded.");
        }
        if (req.requestedAmount().compareTo(bill.getNetPayable()) > 0) {
            throw new BusinessRuleException("REFUND_EXCEEDS_BILL", "Refund amount can't exceed the bill's net payable amount.");
        }
        DiagRefundRequest rr = new DiagRefundRequest(bill, req.requestedAmount(), req.reason());
        RefundRequestSummary saved = RefundRequestSummary.of(refunds.save(rr));

        Patient patient = patients.findByIdAndActiveTrue(bill.getPatientId()).orElse(null);
        String detail = DiffBuilder.start()
                .entered("Requested Amount", req.requestedAmount())
                .entered("Reason", req.reason())
                .build();
        auditLog.recordForDiagBill("Diagnostics Billing", "Diagnostics Refund Requested", detail,
                bill.getPatientId(), patient != null ? patient.getPatientNumber() : null, bill.getDiagId());

        return saved;
    }

    /** Backs the Admin panel's "Refund, Diagnostics" approval queue. */
    @Transactional(readOnly = true)
    public List<RefundRequestSummary> pending() {
        return refunds.findAllByStatusOrderByCreatedAtAsc("pending").stream().map(RefundRequestSummary::of).toList();
    }

    @Transactional
    public RefundRequestSummary review(UUID id, boolean approve, String note) {
        DiagRefundRequest rr = refunds.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Refund request not found: " + id));
        if (!"pending".equals(rr.getStatus())) {
            throw new BusinessRuleException("ALREADY_REVIEWED", "This refund request was already reviewed.");
        }
        rr.setStatus(approve ? "approved" : "rejected");
        rr.setReviewNote(note);
        DiagBill bill = rr.getBill();
        if (approve) {
            boolean full = rr.getRequestedAmount().compareTo(bill.getNetPayable()) >= 0;
            bill.setStatus(full ? "refunded" : "partially_refunded");
        }
        RefundRequestSummary saved = RefundRequestSummary.of(refunds.save(rr));

        Patient patient = patients.findByIdAndActiveTrue(bill.getPatientId()).orElse(null);
        String detail = DiffBuilder.start()
                .entered("Amount", rr.getRequestedAmount())
                .entered("Note", note)
                .build();
        auditLog.recordForDiagBill("Diagnostics Billing", approve ? "Diagnostics Refund Approved" : "Diagnostics Refund Rejected", detail,
                bill.getPatientId(), patient != null ? patient.getPatientNumber() : null, bill.getDiagId());

        return saved;
    }
}
