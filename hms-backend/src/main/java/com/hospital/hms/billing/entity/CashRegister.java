// File: hms-backend/src/main/java/com/hospital/hms/billing/entity/CashRegister.java
package com.hospital.hms.billing.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * One cashier's shift session (V18). createdBy (from AuditableEntity) IS the
 * cashier who opened it - no separate user_id column, same reasoning as
 * every other module's use of created_by/updated_by for "who did this."
 * ux_cash_registers_one_open_per_user (DB) enforces at most one row with
 * status='open' per createdBy at a time.
 */
@Entity
@Table(schema = "billing", name = "cash_registers")
public class CashRegister extends AuditableEntity {

    @Column(name = "opened_at", nullable = false)
    private OffsetDateTime openedAt = OffsetDateTime.now();

    @Column(name = "opening_balance", nullable = false)
    private BigDecimal openingBalance = BigDecimal.ZERO;

    @Column(name = "closed_at")
    private OffsetDateTime closedAt;

    @Column(name = "closing_balance")
    private BigDecimal closingBalance;

    // Snapshotted at close time - see CashRegisterService.close(). While the
    // register is open, the live equivalent is computed on demand (cashCount()),
    // not tracked incrementally here.
    @Column(name = "total_collected")
    private BigDecimal totalCollected;

    @Column(name = "total_refunded")
    private BigDecimal totalRefunded;

    @Column(nullable = false)
    private String status = "open";

    // Cash-handover receiving (V20): once closed, this register's counted
    // cash is physically handed to Billing & Account. receivedAt stays NULL
    // until someone there confirms receipt - see
    // CashRegisterService.open()'s block on a new register while any
    // closed register for this cashier still has receivedAt == null.
    @Column(name = "received_at")
    private OffsetDateTime receivedAt;

    @Column(name = "received_amount")
    private BigDecimal receivedAmount;

    @Column(name = "received_by")
    private UUID receivedBy;

    @Column(name = "received_note")
    private String receivedNote;

    protected CashRegister() { }

    public CashRegister(BigDecimal openingBalance) {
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
