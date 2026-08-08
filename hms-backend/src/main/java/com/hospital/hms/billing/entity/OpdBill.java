// File: hms-backend/src/main/java/com/hospital/hms/billing/entity/OpdBill.java
package com.hospital.hms.billing.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(schema = "billing", name = "opd_bills")
public class OpdBill extends AuditableEntity {

    // Plain globally-unique auto-increment integer (V18, billing.bill_no_seq)
    // - same pattern as appointments.app_id (V15) - shown to staff instead
    // of the internal UUID, used for refund-request lookup.
    @Column(name = "bill_no")
    private Long billNo;

    // Plain UUID rather than a JPA relationship: patient.patients is a
    // different bounded context, same style as Appointment.patientId.
    @Column(name = "patient_id", nullable = false)
    private UUID patientId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "register_id")
    private CashRegister register;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "marketer_id")
    private Marketer marketer;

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

    protected OpdBill() { }

    public OpdBill(UUID patientId, CashRegister register) {
        this.patientId = patientId;
        this.register = register;
    }

    public Long getBillNo() { return billNo; }
    public void setBillNo(Long billNo) { this.billNo = billNo; }
    public UUID getPatientId() { return patientId; }
    public CashRegister getRegister() { return register; }
    public Marketer getMarketer() { return marketer; }
    public void setMarketer(Marketer marketer) { this.marketer = marketer; }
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
