// File: hms-backend/src/main/java/com/hospital/hms/identity/service/UserService.java
package com.hospital.hms.identity.service;

import com.hospital.hms.audit.service.AuditLogService;
import com.hospital.hms.audit.util.DiffBuilder;
import com.hospital.hms.identity.dto.PasswordResetRequest;
import com.hospital.hms.identity.dto.UserCreateRequest;
import com.hospital.hms.identity.dto.UserSummary;
import com.hospital.hms.identity.dto.UserUpdateRequest;
import com.hospital.hms.identity.entity.Role;
import com.hospital.hms.identity.entity.User;
import com.hospital.hms.identity.repository.RoleRepository;
import com.hospital.hms.identity.repository.UserRepository;
import com.hospital.hms.shared.exception.BusinessRuleException;
import com.hospital.hms.shared.exception.ResourceNotFoundException;
import com.hospital.hms.shared.security.CurrentUserProvider;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Admin > Users: list accounts and create new ones with one or more roles
 * assigned at creation. This is the mechanism for controlling access to each
 * finished module - a role only grants what's wired up in role_permissions
 * (V7__identity_seed.sql), so e.g. giving someone the RECEPTIONIST role is
 * what lets them use Patient Registration; ADMIN/SUPER_ADMIN already have
 * every permission including USER_MANAGE itself. A user can hold several
 * roles at once (e.g. RECEPTIONIST + a future BILLING role). fullName and
 * designation (V21) are required at creation - per explicit user request,
 * the Name (not username) is what's shown everywhere in the UI.
 */
@Service
public class UserService {

    private static final String SUPER_ADMIN = "SUPER_ADMIN";

    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLog;
    private final CurrentUserProvider currentUser;
    private final UserNumberGenerator numberGenerator;

    public UserService(UserRepository users, RoleRepository roles, PasswordEncoder passwordEncoder,
                        AuditLogService auditLog, CurrentUserProvider currentUser, UserNumberGenerator numberGenerator) {
        this.users = users;
        this.roles = roles;
        this.passwordEncoder = passwordEncoder;
        this.auditLog = auditLog;
        this.currentUser = currentUser;
        this.numberGenerator = numberGenerator;
    }

    /** name filters to accounts whose full name contains the text (case-insensitive) - Admin > Users' search-by-name. Always ascending by Id (V30). */
    @Transactional(readOnly = true)
    public List<UserSummary> list(String name) {
        List<User> rows = (name == null || name.isBlank())
                ? users.findAllByActiveTrueOrderByUserNumberAsc()
                : users.findAllByActiveTrueAndFullNameContainingIgnoreCaseOrderByUserNumberAsc(name.trim());
        return rows.stream().map(this::summary).toList();
    }

    @Transactional
    public UserSummary create(UserCreateRequest req) {
        if (users.existsByUsernameAndActiveTrue(req.username())) {
            throw new BusinessRuleException("DUPLICATE_USERNAME", "That username is already taken.");
        }

        // Dedupe (LinkedHashSet keeps the order the user picked them in) and
        // resolve every role up front so a typo/removed role fails the whole
        // request with a clear message rather than silently assigning a subset.
        Set<String> requestedNames = new LinkedHashSet<>(req.roles());
        Set<Role> resolved = resolveRoles(requestedNames);
        requireCanAssignRoles(requestedNames);

        User user = new User();
        user.setUserNumber(numberGenerator.generate());
        user.setUsername(req.username());
        user.setEmail(blankToNull(req.email()));
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setFullName(req.fullName());
        user.setDesignation(req.designation());
        user.getRoles().addAll(resolved);

        User saved = users.save(user);
        String detail = DiffBuilder.start()
                .entered("Name", saved.getFullName())
                .entered("Designation", saved.getDesignation())
                .entered("Username", saved.getUsername())
                .entered("Roles", String.join(", ", requestedNames))
                .build();
        auditLog.record("Admin", "User Created", detail);

        return summary(saved);
    }

    /**
     * Admin > Users "Edit" action - change name/designation/email and roles.
     * Username and password are untouched here. Per explicit user decision:
     * a Super Admin account can only be edited by another Super Admin, and
     * only a Super Admin can grant the Super Admin role to anyone.
     */
    @Transactional
    public UserSummary update(UUID id, UserUpdateRequest req) {
        User target = users.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        requireCanEditTarget(target);

        Set<String> requestedNames = new LinkedHashSet<>(req.roles());
        Set<Role> resolved = resolveRoles(requestedNames);
        requireCanAssignRoles(requestedNames);

        String existingRoles = String.join(", ", target.getRoles().stream().map(Role::getName).sorted().toList());
        String detail = DiffBuilder.start()
                .changed("Name", target.getFullName(), req.fullName())
                .changed("Designation", target.getDesignation(), req.designation())
                .changed("Email", target.getEmail(), blankToNull(req.email()))
                .changed("Roles", existingRoles, String.join(", ", requestedNames))
                .build();

        target.setFullName(req.fullName());
        target.setDesignation(req.designation());
        target.setEmail(blankToNull(req.email()));
        target.getRoles().clear();
        target.getRoles().addAll(resolved);

        User saved = users.save(target);
        auditLog.record("Admin", "User Edited", detail);
        return summary(saved);
    }

    /**
     * Admin > Users "Reset Password" action - admin sets a new temporary
     * password directly (same UX as the create-user form). Same Super Admin
     * protection as update(): only a Super Admin can reset a Super Admin's
     * password. The new password itself is never written to the audit log.
     */
    @Transactional
    public void resetPassword(UUID id, PasswordResetRequest req) {
        User target = users.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        requireCanEditTarget(target);

        target.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        users.save(target);
        auditLog.record("Admin", "Password Reset", "Password reset for " + target.getFullName() + " (" + target.getUsername() + ")");
    }

    private Set<Role> resolveRoles(Set<String> names) {
        Set<Role> resolved = new LinkedHashSet<>();
        for (String name : names) {
            resolved.add(roles.findByNameAndActiveTrue(name)
                    .orElseThrow(() -> new BusinessRuleException("UNKNOWN_ROLE", "No such role: " + name)));
        }
        return resolved;
    }

    /** Only a Super Admin can grant the Super Admin role to anyone, including on their own account. */
    private void requireCanAssignRoles(Set<String> requestedNames) {
        if (requestedNames.contains(SUPER_ADMIN) && !requesterIsSuperAdmin()) {
            throw new BusinessRuleException("FORBIDDEN_ROLE_ASSIGN", "Only a Super Admin can assign the Super Admin role.");
        }
    }

    /** Only a Super Admin can edit or reset the password of another Super Admin account. */
    private void requireCanEditTarget(User target) {
        if (isSuperAdmin(target) && !requesterIsSuperAdmin()) {
            throw new BusinessRuleException("FORBIDDEN_SUPER_ADMIN", "Only a Super Admin can edit or reset the password of a Super Admin account.");
        }
    }

    private boolean requesterIsSuperAdmin() {
        return users.findByIdAndActiveTrue(currentUser.requireId()).map(this::isSuperAdmin).orElse(false);
    }

    private boolean isSuperAdmin(User user) {
        return user.getRoles().stream().anyMatch(r -> SUPER_ADMIN.equals(r.getName()));
    }

    private UserSummary summary(User user) {
        List<String> roleNames = user.getRoles().stream().map(Role::getName).sorted().toList();
        return new UserSummary(user.getId(), user.getUserNumber(), user.getUsername(), user.getEmail(), user.getFullName(), user.getDesignation(), user.getStatus(), roleNames);
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s;
    }
}
