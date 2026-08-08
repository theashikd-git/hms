// File: hms-backend/src/main/java/com/hospital/hms/billing/entity/Marketer.java
package com.hospital.hms.billing.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Admin-managed referral-source list, selectable on an OPD bill (V18). */
@Entity
@Table(schema = "billing", name = "marketers")
public class Marketer extends AuditableEntity {

    @Column(nullable = false)
    private String name;

    protected Marketer() { }

    public Marketer(String name) {
        this.name = name;
    }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
}
