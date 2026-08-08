package com.hospital.hms.identity.service;

import com.hospital.hms.identity.dto.AuthResponse;
import com.hospital.hms.identity.dto.UserSummary;
import com.hospital.hms.identity.entity.LoginHistory;
import com.hospital.hms.identity.entity.Permission;
import com.hospital.hms.identity.entity.RefreshToken;
import com.hospital.hms.identity.entity.Role;
import com.hospital.hms.identity.entity.User;
import com.hospital.hms.identity.repository.LoginHistoryRepository;
import com.hospital.hms.identity.repository.RefreshTokenRepository;
import com.hospital.hms.identity.repository.UserRepository;
import com.hospital.hms.shared.security.JwtProperties;
import com.hospital.hms.shared.security.JwtService;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Authentication use cases: login (with lockout), token refresh, and logout.
 * Access tokens carry permission codes as authorities; refresh tokens are
 * opaque, persisted hashed, and revocable.
 */
@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCK_MINUTES = 15;

    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final LoginHistoryRepository loginHistory;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final JwtProperties jwtProperties;

    public AuthService(UserRepository users, RefreshTokenRepository refreshTokens,
                       LoginHistoryRepository loginHistory, PasswordEncoder passwordEncoder,
                       JwtService jwtService, JwtProperties jwtProperties) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.loginHistory = loginHistory;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.jwtProperties = jwtProperties;
    }

    @Transactional
    public AuthResponse login(String username, String rawPassword) {
        User user = users.findByUsernameAndActiveTrue(username)
                .orElseThrow(() -> new BadCredentialsException("Invalid username or password"));

        OffsetDateTime now = OffsetDateTime.now();
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(now)) {
            throw new LockedException("Account is locked. Try again later.");
        }

        if (!passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
            registerFailedAttempt(user);
            loginHistory.save(new LoginHistory(user.getId(), "failed_login"));
            throw new BadCredentialsException("Invalid username or password");
        }

        // success: reset counters
        user.setFailedAttempts(0);
        user.setLockedUntil(null);
        users.save(user);
        loginHistory.save(new LoginHistory(user.getId(), "login"));

        return issueTokens(user);
    }

    @Transactional
    public AuthResponse refresh(String rawRefreshToken) {
        String hash = TokenHasher.sha256(rawRefreshToken);
        RefreshToken stored = refreshTokens.findByTokenHash(hash)
                .filter(t -> t.isActive(OffsetDateTime.now()))
                .orElseThrow(() -> new BadCredentialsException("Invalid or expired refresh token"));

        User user = users.findByIdAndActiveTrue(stored.getUserId())
                .orElseThrow(() -> new BadCredentialsException("User no longer active"));

        // Rotate is intentionally avoided so a new access token can be issued while
        // the existing refresh token remains valid until expiry or explicit logout.
        String access = jwtService.generateAccessToken(user.getId(), permissionCodes(user));
        return new AuthResponse(access, rawRefreshToken, summary(user));
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        String hash = TokenHasher.sha256(rawRefreshToken);
        refreshTokens.findByTokenHash(hash).ifPresent(token -> {
            if (token.getRevokedAt() == null) {
                token.setRevokedAt(OffsetDateTime.now());
                refreshTokens.save(token);
                loginHistory.save(new LoginHistory(token.getUserId(), "logout"));
            }
        });
    }

    private AuthResponse issueTokens(User user) {
        String access = jwtService.generateAccessToken(user.getId(), permissionCodes(user));

        String rawRefresh = UUID.randomUUID().toString() + UUID.randomUUID();
        OffsetDateTime expiry = OffsetDateTime.now().plus(jwtProperties.getRefreshTokenTtl());
        refreshTokens.save(new RefreshToken(user.getId(), TokenHasher.sha256(rawRefresh), expiry));

        return new AuthResponse(access, rawRefresh, summary(user));
    }

    private void registerFailedAttempt(User user) {
        int attempts = user.getFailedAttempts() + 1;
        user.setFailedAttempts(attempts);
        if (attempts >= MAX_FAILED_ATTEMPTS) {
            user.setLockedUntil(OffsetDateTime.now().plusMinutes(LOCK_MINUTES));
        }
        users.save(user);
    }

    private Set<String> permissionCodes(User user) {
        return user.getRoles().stream()
                .flatMap(r -> r.getPermissions().stream())
                .map(Permission::getCode)
                .collect(Collectors.toSet());
    }

    private UserSummary summary(User user) {
        List<String> roleNames = user.getRoles().stream()
                .map(Role::getName)
                .sorted()
                .toList();
        return new UserSummary(user.getId(), user.getUserNumber(), user.getUsername(), user.getEmail(), user.getFullName(), user.getDesignation(), user.getStatus(), roleNames);
    }
}
