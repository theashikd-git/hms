// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/entity/DiagBill.java
package com.hospital.hms.diagnostics.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.util.UUID;

/** One confirmed diagnostics bill (V19) - structural mirror of billing.OpdBill, minus a marketer field (not used on OPD's current screen either). */
@Entity
@Table(schema = "diagnostics", name = "diag_bills")
public class DiagBill extends AuditableEntity {

    // Plain globally-unique auto-increment integer (V19, diagnostics.diag_id_seq)
    // - same pattern as billing.opd_bills.bill_no - shown to staff instead
    // of the internal UUID, used for refund-request lookup.
    @Column(name = "diag_id")
    private Long diagId;

    // Plain UUID rather than a JPA relationship: patient.patients is a
    // different bounded context, same style as billing.OpdBill.patientId.
    @Column(name = "patient_id", nullable = false)
    private UUID patientId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "register_id")
    private DiagCashRegister register;

    @Column(name = "sub_total", nullable = false)
    private BigDecimal subTotal = BigDecimal.ZERO;

    @Column(nullable = false)
    private BigDecimal discount = BigDecimal.ZERO;

    @Column(name = "net_payable", nullable = false)
    private BigDecimal netPayable = BigDecimal.ZERO;

    @Column(name = "payment_method", nullable = false)
    private String paymentMethod = "cash";

    @Column(name = "cash_received", nullable = false)
    private BigDecimal cashReceived = BigDecimal.ZERO;

    @Column(name = "change_amount", nullable = false)
    private BigDecimal changeAmount = BigDecimal.ZERO;

    @Column(nullable = false)
    private String status = "confirmed";

    protected DiagBill() { }

    public DiagBill(UUID patientId, DiagCashRegister register) {
        this.patientId = patientId;
        this.register = register;
    }

    public Long getDiagId() { return diagId; }
    public void setDiagId(Long diagId) { this.diagId = diagId; }
    public UUID getPatientId() { return patientId; }
    public DiagCashRegister getRegister() { return register; }
    public BigDecimal getSubTotal() { return subTotal; }
    public void setSubTotal(BigDecimal subTotal) { this.subTotal = subTotal; }
    public BigDecimal getDiscount() { return discount; }
    public void setDiscount(BigDecimal discount) { this.discount = discount; }
    public BigDecimal getNetPayable() { return netPayable; }
    public void setNetPayable(BigDecimal netPayable) { this.netPayable = netPayable; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public BigDecimal getCashReceived() { return cashReceived; }
    public void setCashReceived(BigDecimal cashReceived) { this.cashReceived = cashReceived; }
    public BigDecimal getChangeAmount() { return changeAmount; }
    public void setChangeAmount(BigDecimal changeAmount) { this.changeAmount = changeAmount; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
