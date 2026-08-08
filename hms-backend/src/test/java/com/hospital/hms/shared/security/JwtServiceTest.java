package com.hospital.hms.shared.security;

import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Unit tests for token issuing/parsing - no Spring context or database. */
class JwtServiceTest {

    private JwtService service() {
        JwtProperties props = new JwtProperties();
        props.setSecret("test-secret-that-is-at-least-32-bytes-long!!");
        props.setAccessTokenTtl(Duration.ofMinutes(15));
        props.setRefreshTokenTtl(Duration.ofDays(7));
        return new JwtService(props);
    }

    @Test
    void accessTokenRoundTripsSubjectAndAuthorities() {
        JwtService jwt = service();
        UUID userId = UUID.randomUUID();

        String token = jwt.generateAccessToken(userId, List.of("PATIENT_CREATE", "PATIENT_VIEW"));
        Claims claims = jwt.parse(token).getPayload();

        assertThat(claims.getSubject()).isEqualTo(userId.toString());
        assertThat(jwt.extractAuthorities(claims)).containsExactly("PATIENT_CREATE", "PATIENT_VIEW");
    }

    @Test
    void tamperedTokenIsRejected() {
        JwtService jwt = service();
        String token = jwt.generateAccessToken(UUID.randomUUID(), List.of());
        String tampered = token.substring(0, token.length() - 2) + "xx";

        assertThatThrownBy(() -> jwt.parse(tampered)).isInstanceOf(RuntimeException.class);
    }
}
