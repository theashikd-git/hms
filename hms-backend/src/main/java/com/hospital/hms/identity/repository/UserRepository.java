package com.hospital.hms.identity.repository;

import com.hospital.hms.identity.entity.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    @EntityGraph(attributePaths = {"roles", "roles.permissions"})
    Optional<User> findByUsernameAndActiveTrue(String username);

    @EntityGraph(attributePaths = {"roles", "roles.permissions"})
    Optional<User> findByIdAndActiveTrue(UUID id);

    // Ascending by the plain sequential Id (V30) - Admin > Users' default list order.
    @EntityGraph(attributePaths = "roles")
    List<User> findAllByActiveTrueOrderByUserNumberAsc();

    // Admin > Users search-by-name (V21) - matches the Name shown in the
    // UI, not the login username. Still ascending by Id (V30) so the column
    // stays in the same order whether or not a search is active.
    @EntityGraph(attributePaths = "roles")
    List<User> findAllByActiveTrueAndFullNameContainingIgnoreCaseOrderByUserNumberAsc(String name);

    boolean existsByUsernameAndActiveTrue(String username);
}
