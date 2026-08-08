// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/entity/DiagRefundRequest.java
package com.hospital.hms.diagnostics.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.*;

import java.math.BigDecimal;

/**
 * Cashier-initiated, admin-approved refund workflow (V19) - structural
 * mirror of billing.RefundRequest, own table so Diagnostics refunds are
 * reviewed separately from OPD refunds (Admin gets two tabs). createdBy is
 * who requested it; updatedBy (once reviewed) is the admin who
 * approved/rejected it - no separate requested_by/reviewed_by columns.
 * Named DiagRefundRequest (not RefundRequest) - a plain "RefundRequest"
 * here would collide with billing.entity.RefundRequest at startup (same
 * reasoning as DiagCashRegister vs billing.CashRegister).
 */
@Entity
@Table(schema = "diagnostics", name = "refund_requests")
public class DiagRefundRequest extends AuditableEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "bill_id")
    private DiagBill bill;

    @Column(name = "requested_amount", nullable = false)
    private BigDecimal requestedAmount;

    @Column(nullable = false)
    private String reason;

    @Column(nullable = false)
    private String status = "pending";

    @Column(name = "review_note")
    private String reviewNote;

    protected DiagRefundRequest() { }

    public DiagRefundRequest(DiagBill bill, BigDecimal requestedAmount, String reason) {
        this.bill = bill;
        this.requestedAmount = requestedAmount;
        this.reason = reason;
    }

    public DiagBill getBill() { return bill; }
    public BigDecimal getRequestedAmount() { return requestedAmount; }
    public String getReason() { return reason; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getReviewNote() { return reviewNote; }
    public void setReviewNote(String reviewNote) { this.reviewNote = reviewNote; }
}
