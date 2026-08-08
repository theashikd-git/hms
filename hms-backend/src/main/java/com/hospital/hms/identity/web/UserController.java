// File: hms-backend/src/main/java/com/hospital/hms/identity/web/UserController.java
package com.hospital.hms.identity.web;

import com.hospital.hms.identity.dto.PasswordResetRequest;
import com.hospital.hms.identity.dto.UserCreateRequest;
import com.hospital.hms.identity.dto.UserSummary;
import com.hospital.hms.identity.dto.UserUpdateRequest;
import com.hospital.hms.identity.service.UserService;
import com.hospital.hms.shared.web.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Admin > Users screen: list accounts and create new ones with a role.
 * Gated by USER_MANAGE, which only SUPER_ADMIN/ADMIN hold by default
 * (V7__identity_seed.sql) - so only admins can grant module access to
 * other users.
 */
@RestController
@RequestMapping("/api/v1/identity/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    /** ?name= filters to accounts whose full name contains the text (Admin > Users' search-by-name, V21). */
    @GetMapping
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    public ApiResponse<List<UserSummary>> list(@RequestParam(required = false) String name) {
        return ApiResponse.ok(userService.list(name));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    public ApiResponse<UserSummary> create(@Valid @RequestBody UserCreateRequest request) {
        return ApiResponse.ok(userService.create(request), "User created");
    }

    /** Edit name/designation/email/roles. Super Admin accounts can only be edited by another Super Admin. */
    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    public ApiResponse<UserSummary> update(@PathVariable UUID id, @Valid @RequestBody UserUpdateRequest request) {
        return ApiResponse.ok(userService.update(id, request), "User updated");
    }

    /** Admin sets a new temporary password directly for the account. */
    @PostMapping("/{id}/reset-password")
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    public ApiResponse<Void> resetPassword(@PathVariable UUID id, @Valid @RequestBody PasswordResetRequest request) {
        userService.resetPassword(id, request);
        return ApiResponse.ok(null, "Password reset");
    }
}
