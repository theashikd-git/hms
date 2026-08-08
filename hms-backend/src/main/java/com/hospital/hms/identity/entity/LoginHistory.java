package com.hospital.hms.identity.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.UuidGenerator;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Append-only record of authentication events. */
@Entity
@Table(schema = "identity", name = "login_history")
public class LoginHistory {

    @Id
    @UuidGenerator
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false)
    private String event; // login | logout | failed_login

    @Column(name = "created_at", insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    protected LoginHistory() { }

    public LoginHistory(UUID userId, String event) {
        this.userId = userId;
        this.event = event;
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public String getEvent() { return event; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
