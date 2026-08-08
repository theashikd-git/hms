package com.hospital.hms.shared.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.auditing.DateTimeProvider;
import org.springframework.data.domain.AuditorAware;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

/**
 * Enables JPA auditing and resolves the current user id (from the JWT subject
 * in the security context) so created_by / updated_by are filled automatically.
 */
@Configuration
@EnableJpaAuditing(auditorAwareRef = "auditorProvider", dateTimeProviderRef = "dateTimeProvider")
public class JpaAuditingConfig {

    @Bean
    public AuditorAware<UUID> auditorProvider() {
        return () -> {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth == null || !auth.isAuthenticated() || auth.getName() == null) {
                return Optional.empty();
            }
            try {
                return Optional.of(UUID.fromString(auth.getName()));
            } catch (IllegalArgumentException ex) {
                // Principal is not a user id (e.g. anonymous) - leave audit user empty.
                return Optional.empty();
            }
        };
    }

    /**
     * Spring Data's default DateTimeProvider hands out LocalDateTime, which
     * Hibernate cannot bind into the OffsetDateTime-typed createdAt/updatedAt
     * fields on AuditableEntity ("Cannot convert unsupported date type
     * java.time.LocalDateTime to java.time.OffsetDateTime"). Every
     * AuditableEntity needs this to save at all.
     */
    @Bean
    public DateTimeProvider dateTimeProvider() {
        return () -> Optional.of(OffsetDateTime.now());
    }
}
