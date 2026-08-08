package com.hospital.hms.identity.service;

import com.hospital.hms.identity.dto.AuthResponse;
import com.hospital.hms.identity.entity.RefreshToken;
import com.hospital.hms.identity.entity.User;
import com.hospital.hms.identity.repository.LoginHistoryRepository;
import com.hospital.hms.identity.repository.RefreshTokenRepository;
import com.hospital.hms.identity.repository.UserRepository;
import com.hospital.hms.shared.security.JwtProperties;
import com.hospital.hms.shared.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Duration;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Unit tests for the login use case with mocked repositories. */
class AuthServiceTest {

    private UserRepository users;
    private RefreshTokenRepository refreshTokens;
    private LoginHistoryRepository loginHistory;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        users = mock(UserRepository.class);
        refreshTokens = mock(RefreshTokenRepository.class);
        loginHistory = mock(LoginHistoryRepository.class);
        PasswordEncoder encoder = new BCryptPasswordEncoder();

        JwtProperties props = new JwtProperties();
        props.setSecret("test-secret-that-is-at-least-32-bytes-long!!");
        props.setAccessTokenTtl(Duration.ofMinutes(15));
        props.setRefreshTokenTtl(Duration.ofDays(7));

        authService = new AuthService(users, refreshTokens, loginHistory, encoder,
                new JwtService(props), props);

        User user = new User();
        try {
            java.lang.reflect.Field idField = null;
            Class<?> c = user.getClass();
            while (c != null) {
                try {
                    idField = c.getDeclaredField("id");
                    break;
                } catch (NoSuchFieldException e) {
                    c = c.getSuperclass();
                }
            }
            if (idField != null) {
                idField.setAccessible(true);
                idField.set(user, UUID.randomUUID());
            } else {
                throw new IllegalStateException("id field not found on User hierarchy");
            }
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
        user.setUsername("admin");
        user.setPasswordHash(encoder.encode("Admin@12345"));
        user.setStatus("active");
        when(users.findByUsernameAndActiveTrue("admin")).thenReturn(Optional.of(user));
    }

    @Test
    void loginWithCorrectPasswordIssuesTokens() {
        AuthResponse response = authService.login("admin", "Admin@12345");

        assertThat(response.accessToken()).isNotBlank();
        assertThat(response.refreshToken()).isNotBlank();
        assertThat(response.user().username()).isEqualTo("admin");
        verify(refreshTokens).save(any(RefreshToken.class));
    }

    @Test
    void loginWithWrongPasswordIsRejected() {
        assertThatThrownBy(() -> authService.login("admin", "wrong"))
                .isInstanceOf(BadCredentialsException.class);
    }

    @Test
    void loginWithUnknownUserIsRejected() {
        assertThatThrownBy(() -> authService.login("ghost", "whatever"))
                .isInstanceOf(BadCredentialsException.class);
    }
}
