// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/entity/DiagCashRegister.java
package com.hospital.hms.diagnostics.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * One cashier's Diagnostics-billing shift session (V19) - a separate table
 * from billing.cash_registers (OPD's own), per the explicit decision that
 * Diagnostics gets its own open/close/count cycle rather than sharing OPD's
 * register. Same shape and reasoning as billing.CashRegister otherwise:
 * createdBy IS the cashier who opened it, no separate user_id column.
 * Named DiagCashRegister (not CashRegister) - Hibernate/Spring default
 * entity and bean names to the simple class name, and a plain
 * "CashRegister" here would collide with billing.entity.CashRegister at
 * startup (both @Entity, no explicit name) even though they're in
 * different packages/schemas.
 */
@Entity
@Table(schema = "diagnostics", name = "cash_registers")
public class DiagCashRegister extends AuditableEntity {

    @Column(name = "opened_at", nullable = false)
    private OffsetDateTime openedAt = OffsetDateTime.now();

    @Column(name = "opening_balance", nullable = false)
    private BigDecimal openingBalance = BigDecimal.ZERO;

    @Column(name = "closed_at")
    private OffsetDateTime closedAt;

    @Column(name = "closing_balance")
    private BigDecimal closingBalance;

    @Column(name = "total_collected")
    private BigDecimal totalCollected;

    @Column(name = "total_refunded")
    private BigDecimal totalRefunded;

    @Column(nullable = false)
    private String status = "open";

    // Cash-handover receiving (V20): once closed, this register's counted
    // cash is physically handed to Billing & Account. receivedAt stays NULL
    // until someone there confirms receipt - see
    // DiagCashRegisterService.open()'s block on a new register while any
    // closed register for this cashier still has receivedAt == null.
    @Column(name = "received_at")
    private OffsetDateTime receivedAt;

    @Column(name = "received_amount")
    private BigDecimal receivedAmount;

    @Column(name = "received_by")
    private UUID receivedBy;

    @Column(name = "received_note")
    private String receivedNote;

    protected DiagCashRegister() { }

    public DiagCashRegister(BigDecimal openingBalance) {
        this.openingBalance = openingBalance;
    }

    public OffsetDateTime getOpenedAt() { return openedAt; }
    public BigDecimal getOpeningBalance() { return openingBalance; }
    public OffsetDateTime getClosedAt() { return closedAt; }
    public void setClosedAt(OffsetDateTime closedAt) { this.closedAt = closedAt; }
    public BigDecimal getClosingBalance() { return closingBalance; }
    public void setClosingBalance(BigDecimal closingBalance) { this.closingBalance = closingBalance; }
    public BigDecimal getTotalCollected() { return totalCollected; }
    public void setTotalCollected(BigDecimal totalCollected) { this.totalCollected = totalCollected; }
    public BigDecimal getTotalRefunded() { return totalRefunded; }
    public void setTotalRefunded(BigDecimal totalRefunded) { this.totalRefunded = totalRefunded; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public OffsetDateTime getReceivedAt() { return receivedAt; }
    public void setReceivedAt(OffsetDateTime receivedAt) { this.receivedAt = receivedAt; }
    public BigDecimal getReceivedAmount() { return receivedAmount; }
    public void setReceivedAmount(BigDecimal receivedAmount) { this.receivedAmount = receivedAmount; }
    public UUID getReceivedBy() { return receivedBy; }
    public void setReceivedBy(UUID receivedBy) { this.receivedBy = receivedBy; }
    public String getReceivedNote() { return receivedNote; }
    public void setReceivedNote(String receivedNote) { this.receivedNote = receivedNote; }
}
