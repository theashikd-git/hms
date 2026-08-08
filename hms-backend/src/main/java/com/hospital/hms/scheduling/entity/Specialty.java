// File: hms-backend/src/main/java/com/hospital/hms/scheduling/entity/Specialty.java
package com.hospital.hms.scheduling.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/**
 * No standalone admin screen for this - DoctorService finds-or-creates a
 * Specialty by name from the free-text "Specialty" field on the Doctor form,
 * so Admin never has to manage a separate lookup list.
 */
@Entity
@Table(schema = "scheduling", name = "specialties")
public class Specialty extends AuditableEntity {

    @Column(nullable = false)
    private String name;

    private String description;

    protected Specialty() { }

    public Specialty(String name) {
        this.name = name;
    }

    public String getName() { return name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}
