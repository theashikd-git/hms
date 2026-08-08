package com.hospital.hms.identity.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.*;

import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(schema = "identity", name = "users")
public class User extends AuditableEntity {

    // Plain sequential id (1, 2, 3...) shown in Admin > Users instead of the
    // internal UUID - same idea as scheduling.Doctor's doctorNumber (V14).
    @Column(name = "user_number", nullable = false, unique = true)
    private Long userNumber;

    @Column(nullable = false)
    private String username;

    private String email;

    // Display name shown everywhere a staff member's identity appears in
    // the UI (OPD/Diagnostics prints, Billing & Account, the app header) -
    // username stays the login identifier, fullName is what people actually
    // see. See V21.
    @Column(name = "full_name")
    private String fullName;

    private String designation;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(nullable = false)
    private String status = "active";

    @Column(name = "failed_attempts", nullable = false)
    private int failedAttempts = 0;

    @Column(name = "locked_until")
    private OffsetDateTime lockedUntil;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(schema = "identity", name = "user_roles",
            joinColumns = @JoinColumn(name = "user_id"),
            inverseJoinColumns = @JoinColumn(name = "role_id"))
    private Set<Role> roles = new HashSet<>();

    public Long getUserNumber() { return userNumber; }
    public void setUserNumber(Long userNumber) { this.userNumber = userNumber; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getDesignation() { return designation; }
    public void setDesignation(String designation) { this.designation = designation; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public int getFailedAttempts() { return failedAttempts; }
    public void setFailedAttempts(int failedAttempts) { this.failedAttempts = failedAttempts; }

    public OffsetDateTime getLockedUntil() { return lockedUntil; }
    public void setLockedUntil(OffsetDateTime lockedUntil) { this.lockedUntil = lockedUntil; }

    public Set<Role> getRoles() { return roles; }
}
