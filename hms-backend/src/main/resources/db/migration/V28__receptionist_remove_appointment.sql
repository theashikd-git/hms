-- =====================================================================
-- V28__receptionist_remove_appointment.sql
-- Per explicit user request: the Receptionist role should no longer
-- include the Appointment module - appointment booking is Call Center's
-- job (V23). Revokes APPOINTMENT_MANAGE from RECEPTIONIST; its other
-- permissions (PATIENT_CREATE, PATIENT_VIEW) are untouched, so Receptionist
-- still covers Registration.
-- =====================================================================

DELETE FROM identity.role_permissions
WHERE role_id = (SELECT id FROM identity.roles WHERE name = 'RECEPTIONIST')
  AND permission_id = (SELECT id FROM identity.permissions WHERE code = 'APPOINTMENT_MANAGE');
