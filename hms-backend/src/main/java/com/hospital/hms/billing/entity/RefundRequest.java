// File: hms-backend/src/main/java/com/hospital/hms/billing/entity/RefundRequest.java
package com.hospital.hms.billing.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.*;

import java.math.BigDecimal;

/**
 * Cashier-initiated, admin-approved refund workflow (V18). createdBy is who
 * requested it; updatedBy (once reviewed) is the admin who approved/rejected
 * it - no separate requested_by/reviewed_by columns needed, same reasoning
 * as CashRegister's use of createdBy.
 */
@Entity
@Table(schema = "billing", name = "refund_requests")
public class RefundRequest extends AuditableEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "bill_id")
    private OpdBill bill;

    @Column(name = "requested_amount", nullable = false)
    private BigDecimal requestedAmount;

    @Column(nullable = false)
    private String reason;

    @Column(nullable = false)
    private String status = "pending";

    @Column(name = "review_note")
    private String reviewNote;

    protected RefundRequest() { }

    public RefundRequest(OpdBill bill, BigDecimal requestedAmount, String reason) {
        this.bill = bill;
        this.requestedAmount = requestedAmount;
        this.reason = reason;
    }

    public OpdBill getBill() { return bill; }
    public BigDecimal getRequestedAmount() { return requestedAmount; }
    public String getReason() { return reason; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getReviewNote() { return reviewNote; }
    public void setReviewNote(String reviewNote) { this.reviewNote = reviewNote; }
}
