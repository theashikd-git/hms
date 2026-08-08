// File: hms-backend/src/main/java/com/hospital/hms/billing/service/RefundRequestService.java
package com.hospital.hms.billing.service;

import com.hospital.hms.audit.service.AuditLogService;
import com.hospital.hms.audit.util.DiffBuilder;
import com.hospital.hms.billing.dto.RefundRequestRequest;
import com.hospital.hms.billing.dto.RefundRequestSummary;
import com.hospital.hms.billing.entity.OpdBill;
import com.hospital.hms.billing.entity.RefundRequest;
import com.hospital.hms.billing.repository.OpdBillRepository;
import com.hospital.hms.billing.repository.RefundRequestRepository;
import com.hospital.hms.patient.entity.Patient;
import com.hospital.hms.patient.repository.PatientRepository;
import com.hospital.hms.shared.exception.BusinessRuleException;
import com.hospital.hms.shared.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * Multi-step refund workflow: cashier raises a request against a confirmed
 * bill (pending) -> admin approves/rejects. On approval the bill's status
 * becomes refunded/partially_refunded and the amount is deducted from the
 * cashier's Cash Count (computed dynamically from approved requests - see
 * CashRegisterService.cashCount()/close() - not a separate "deduct" step here).
 */
@Service
public class RefundRequestService {

    private final RefundRequestRepository refunds;
    private final OpdBillRepository bills;
    private final PatientRepository patients;
    private final AuditLogService auditLog;

    public RefundRequestService(RefundRequestRepository refunds, OpdBillRepository bills,
                                 PatientRepository patients, AuditLogService auditLog) {
        this.refunds = refunds;
        this.bills = bills;
        this.patients = patients;
        this.auditLog = auditLog;
    }

    @Transactional
    public RefundRequestSummary create(RefundRequestRequest req) {
        OpdBill bill = bills.findByBillNo(req.billNo())
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + req.billNo()));
        if ("refunded".equals(bill.getStatus())) {
            throw new BusinessRuleException("ALREADY_REFUNDED", "This bill has already been fully refunded.");
        }
        if (req.requestedAmount().compareTo(bill.getNetPayable()) > 0) {
            throw new BusinessRuleException("REFUND_EXCEEDS_BILL", "Refund amount can't exceed the bill's net payable amount.");
        }
        RefundRequest rr = new RefundRequest(bill, req.requestedAmount(), req.reason());
        RefundRequest saved = refunds.save(rr);

        Patient patient = patients.findByIdAndActiveTrue(bill.getPatientId()).orElse(null);
        String detail = DiffBuilder.start()
                .entered("Requested Amount", req.requestedAmount())
                .entered("Reason", req.reason())
                .build();
        auditLog.recordForOpdBill("OPD Billing", "OPD Refund Requested", detail,
                bill.getPatientId(), patient != null ? patient.getPatientNumber() : null, bill.getBillNo());

        return RefundRequestSummary.of(saved);
    }

    /** Backs the Admin panel's refund approval queue. */
    @Transactional(readOnly = true)
    public List<RefundRequestSummary> pending() {
        return refunds.findAllByStatusOrderByCreatedAtAsc("pending").stream().map(RefundRequestSummary::of).toList();
    }

    @Transactional
    public RefundRequestSummary review(UUID id, boolean approve, String note) {
        RefundRequest rr = refunds.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Refund request not found: " + id));
        if (!"pending".equals(rr.getStatus())) {
            throw new BusinessRuleException("ALREADY_REVIEWED", "This refund request was already reviewed.");
        }
        rr.setStatus(approve ? "approved" : "rejected");
        rr.setReviewNote(note);
        OpdBill bill = rr.getBill();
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
        auditLog.recordForOpdBill("OPD Billing", approve ? "OPD Refund Approved" : "OPD Refund Rejected", detail,
                bill.getPatientId(), patient != null ? patient.getPatientNumber() : null, bill.getBillNo());

        return saved;
    }
}
