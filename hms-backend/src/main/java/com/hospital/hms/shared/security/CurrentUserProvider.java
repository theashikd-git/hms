// File: hms-backend/src/main/java/com/hospital/hms/shared/security/CurrentUserProvider.java
package com.hospital.hms.shared.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Resolves the current request's authenticated user id from the JWT subject
 * - same source JpaAuditingConfig's auditorProvider reads from. Needed
 * anywhere business logic (not just audit columns) cares who's making the
 * request: e.g. billing's "one open cash register per cashier" and refund
 * request attribution.
 */
@Component
public class CurrentUserProvider {

    public UUID requireId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth.getName() == null) {
            throw new IllegalStateException("No authenticated user in the security context.");
        }
        return UUID.fromString(auth.getName());
    }
}
