// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/entity/DiagnosticTest.java
package com.hospital.hms.diagnostics.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.math.BigDecimal;

/**
 * Admin-managed test catalog (V19) - selectable when adding a line item to a
 * diagnostics bill. Stands in for scheduling.Doctor's outdoor fee, which
 * OPD Billing prices its line items from - a diagnostics bill has no doctor
 * at all, so the price has to come from somewhere this module owns itself.
 */
@Entity
@Table(schema = "diagnostics", name = "diagnostic_tests")
public class DiagnosticTest extends AuditableEntity {

    // Plain sequential id (1, 2, 3...) shown in Admin > Tests instead of the
    // internal UUID - same idea as scheduling.Doctor's doctorNumber (V14).
    @Column(name = "test_number", nullable = false, unique = true)
    private Long testNumber;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private BigDecimal price = BigDecimal.ZERO;

    protected DiagnosticTest() { }

    public DiagnosticTest(String name, BigDecimal price) {
        this.name = name;
        this.price = price;
    }

    public Long getTestNumber() { return testNumber; }
    public void setTestNumber(Long testNumber) { this.testNumber = testNumber; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
}
