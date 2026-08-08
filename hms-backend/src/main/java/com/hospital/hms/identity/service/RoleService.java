// File: hms-backend/src/main/java/com/hospital/hms/identity/service/RoleService.java
package com.hospital.hms.identity.service;

import com.hospital.hms.identity.dto.RoleSummary;
import com.hospital.hms.identity.entity.Role;
import com.hospital.hms.identity.repository.RoleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Backs the Role picker in Admin > Users - roles are data, not a hardcoded enum. */
@Service
public class RoleService {

    private final RoleRepository roles;

    public RoleService(RoleRepository roles) {
        this.roles = roles;
    }

    @Transactional(readOnly = true)
    public List<RoleSummary> list() {
        return roles.findAllByActiveTrueOrderByName().stream()
                .map(r -> new RoleSummary(r.getId(), r.getName(), r.getDescription()))
                .toList();
    }
}
