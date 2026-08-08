// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/entity/DiagBillItem.java
package com.hospital.hms.diagnostics.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.*;

import java.math.BigDecimal;

/**
 * One billed line item (V19). Unlike billing.OpdBillItem.doctorId (a plain
 * UUID, because scheduling.Doctor is a DIFFERENT module), test here is a
 * real JPA @ManyToOne relationship - DiagnosticTest lives in this SAME
 * module, so the cross-module-UUID rule doesn't apply and a real
 * relationship is the correct, more direct choice.
 * description is a point-in-time snapshot of the test's name at billing
 * time - never re-derived from the live catalog on redisplay, so a bill's
 * wording can't drift if a test is renamed/repriced later.
 */
@Entity
@Table(schema = "diagnostics", name = "diag_bill_items")
public class DiagBillItem extends AuditableEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "bill_id")
    private DiagBill bill;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "test_id")
    private DiagnosticTest test;

    @Column(nullable = false)
    private String description;

    @Column(name = "unit_price", nullable = false)
    private BigDecimal unitPrice = BigDecimal.ZERO;

    @Column(nullable = false)
    private int quantity = 1;

    @Column(name = "line_total", nullable = false)
    private BigDecimal lineTotal = BigDecimal.ZERO;

    protected DiagBillItem() { }

    public DiagBillItem(DiagBill bill, DiagnosticTest test, String description, BigDecimal unitPrice, int quantity) {
        this.bill = bill;
        this.test = test;
        this.description = description;
        this.unitPrice = unitPrice;
        this.quantity = quantity;
        this.lineTotal = unitPrice.multiply(BigDecimal.valueOf(quantity));
    }

    public DiagBill getBill() { return bill; }
    public DiagnosticTest getTest() { return test; }
    public String getDescription() { return description; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public int getQuantity() { return quantity; }
    public BigDecimal getLineTotal() { return lineTotal; }
}
