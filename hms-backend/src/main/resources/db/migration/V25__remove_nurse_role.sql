-- =====================================================================
-- V25__remove_nurse_role.sql
-- Per explicit user request: remove "NURSE / Nursing staff" from the
-- Admin > Users role picker. There's no Nursing Station module in the app
-- anymore (removed earlier), so this role no longer applies to any account.
--
-- Soft-deactivate rather than delete, same approach as V24 for DOCTOR: no
-- user currently holds this role (only 'admin'/ADMIN was seeded in V7), and
-- RoleRepository.findAllByActiveTrue* already excludes inactive roles, so
-- this alone removes it from both the create-user and edit-user role lists.
-- =====================================================================

UPDATE identity.roles SET active = false WHERE name = 'NURSE';
