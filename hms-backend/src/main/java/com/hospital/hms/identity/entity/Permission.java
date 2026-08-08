package com.hospital.hms.identity.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.*;

@Entity
@Table(schema = "identity", name = "permissions")
public class Permission extends AuditableEntity {

    @Column(nullable = false)
    private String code;

    private String description;

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}
