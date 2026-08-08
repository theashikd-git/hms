-- =====================================================================
-- V24__remove_doctor_role.sql
-- Per explicit user request: remove "DOCTOR / Clinician" from the Admin >
-- Users role picker. There's no Doctor login/dashboard in the app anymore
-- (removed earlier), so this role no longer applies to any account.
--
-- Soft-deactivate rather than delete: identity.user_roles rows and the
-- role's row itself are left intact (no user currently holds this role -
-- only 'admin'/ADMIN was seeded in V7). RoleRepository.findAllByActiveTrue*
-- already excludes inactive roles, so this alone removes it from both the
-- create-user and edit-user role lists.
-- =====================================================================

UPDATE identity.roles SET active = false WHERE name = 'DOCTOR';
