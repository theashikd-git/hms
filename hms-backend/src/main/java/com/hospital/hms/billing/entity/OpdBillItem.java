// File: hms-backend/src/main/java/com/hospital/hms/billing/entity/OpdBillItem.java
package com.hospital.hms.billing.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * One billed line item. doctorId is set when the line is a doctor
 * consultation charge (auto-priced from scheduling.doctors.outdoor_fee at
 * the moment it's added - "Add Services" search); null for a manual/freeform
 * line item. Plain UUID (not a JPA relationship) since scheduling is a
 * different bounded context, same style as OpdBill.patientId.
 * description is a point-in-time snapshot (e.g. "Consultation - Dr. X") -
 * never re-derived from live doctor data on redisplay, so a bill's wording
 * can't drift if the doctor's name/fee changes later.
 */
@Entity
@Table(schema = "billing", name = "opd_bill_items")
public class OpdBillItem extends AuditableEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "bill_id")
    private OpdBill bill;

    @Column(name = "doctor_id")
    private UUID doctorId;

    @Column(nullable = false)
    private String description;

    @Column(name = "unit_price", nullable = false)
    private BigDecimal unitPrice = BigDecimal.ZERO;

    @Column(nullable = false)
    private int quantity = 1;

    @Column(name = "line_total", nullable = false)
    private BigDecimal lineTotal = BigDecimal.ZERO;

    protected OpdBillItem() { }

    public OpdBillItem(OpdBill bill, UUID doctorId, String description, BigDecimal unitPrice, int quantity) {
        this.bill = bill;
        this.doctorId = doctorId;
        this.description = description;
        this.unitPrice = unitPrice;
        this.quantity = quantity;
        this.lineTotal = unitPrice.multiply(BigDecimal.valueOf(quantity));
    }

    public OpdBill getBill() { return bill; }
    public UUID getDoctorId() { return doctorId; }
    public String getDescription() { return description; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public int getQuantity() { return quantity; }
    public BigDecimal getLineTotal() { return lineTotal; }
}
