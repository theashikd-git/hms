-- =====================================================================
-- V26__remove_super_admin_role.sql
-- Per explicit user request: remove Super Admin "for now" - only Admin
-- stays in the Admin > Users role picker. No access is lost: ADMIN already
-- holds every permission (V7__identity_seed.sql grants SUPER_ADMIN and
-- ADMIN the same full permission set), and the seeded 'admin' account only
-- ever held ADMIN, never SUPER_ADMIN.
--
-- Soft-deactivate rather than delete, same approach as V24 (DOCTOR) and V25
-- (NURSE) - "for now" implies this may come back, and RoleRepository.
-- findAllByActiveTrue* already excludes inactive roles, so this alone
-- removes it from both the create-user and edit-user role lists.
--
-- UserService's Super-Admin-only edit/assign guard (requireCanEditTarget /
-- requireCanAssignRoles) is left in place, not removed - it's inert while
-- nobody holds the role, and protects automatically again if it's ever
-- reactivated.
-- =====================================================================

UPDATE identity.roles SET active = false WHERE name = 'SUPER_ADMIN';
