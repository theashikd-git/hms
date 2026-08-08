package com.hospital.hms.identity.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.*;

import java.util.HashSet;
import java.util.Set;

@Entity
@Table(schema = "identity", name = "roles")
public class Role extends AuditableEntity {

    @Column(nullable = false)
    private String name;

    @Column(name = "is_system", nullable = false)
    private boolean system = false;

    private String description;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(schema = "identity", name = "role_permissions",
            joinColumns = @JoinColumn(name = "role_id"),
            inverseJoinColumns = @JoinColumn(name = "permission_id"))
    private Set<Permission> permissions = new HashSet<>();

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public boolean isSystem() { return system; }
    public void setSystem(boolean system) { this.system = system; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public Set<Permission> getPermissions() { return permissions; }
}
