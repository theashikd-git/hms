// File: hms-backend/src/main/java/com/hospital/hms/identity/web/RoleController.java
package com.hospital.hms.identity.web;

import com.hospital.hms.identity.dto.RoleSummary;
import com.hospital.hms.identity.service.RoleService;
import com.hospital.hms.shared.web.ApiResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Read-only role list for the New User form's role picker. Same gate as Users - only admins assign roles. */
@RestController
@RequestMapping("/api/v1/identity/roles")
public class RoleController {

    private final RoleService roleService;

    public RoleController(RoleService roleService) {
        this.roleService = roleService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    public ApiResponse<List<RoleSummary>> list() {
        return ApiResponse.ok(roleService.list());
    }
}
