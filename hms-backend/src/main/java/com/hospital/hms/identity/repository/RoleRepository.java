// File: hms-backend/src/main/java/com/hospital/hms/identity/repository/RoleRepository.java
package com.hospital.hms.identity.repository;

import com.hospital.hms.identity.entity.Role;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RoleRepository extends JpaRepository<Role, UUID> {

    @EntityGraph(attributePaths = "permissions")
    Optional<Role> findByNameAndActiveTrue(String name);

    List<Role> findAllByActiveTrueOrderByName();
}
