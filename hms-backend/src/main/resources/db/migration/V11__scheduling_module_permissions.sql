-- File: hms-backend/src/main/resources/db/migration/V11__scheduling_module_permissions.sql
-- =====================================================================
-- V11__scheduling_module_permissions.sql
-- Backs the new Appointment module's two-role split:
--   Admin        -> manages Doctors, Departments, Doctor Schedules
--   User/Staff   -> books appointments against available doctor slots
--
-- APPOINTMENT_MANAGE already exists (V7) and is already granted to
-- RECEPTIONIST and DOCTOR - that stays the "book appointments" permission.
-- SCHEDULE_MANAGE is new: the admin-only "manage doctors/departments/
-- schedules" permission. It's granted to SUPER_ADMIN/ADMIN only, same
-- pattern as every other permission in V7 - RECEPTIONIST is deliberately
-- left without it so staff can book but not edit doctor master data.
--
-- Also adds doctors.slot_duration_minutes: appointment slots are generated
-- from a doctor's weekly availability windows, and this is the step size.
-- =====================================================================

INSERT INTO identity.permissions (code, description) VALUES
    ('SCHEDULE_MANAGE', 'Manage doctors, departments, and doctor schedules (availability)')
ON CONFLICT (code) DO NOTHING;

INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM identity.roles r
JOIN identity.permissions p ON p.code = 'SCHEDULE_MANAGE'
WHERE r.name IN ('SUPER_ADMIN', 'ADMIN')
ON CONFLICT (role_id, permission_id) DO NOTHING;

ALTER TABLE scheduling.doctors
    ADD COLUMN IF NOT EXISTS slot_duration_minutes integer NOT NULL DEFAULT 30;

ALTER TABLE scheduling.doctors
    ADD CONSTRAINT ck_doctors_slot_duration CHECK (slot_duration_minutes > 0);

COMMENT ON COLUMN scheduling.doctors.slot_duration_minutes IS 'Length of one bookable appointment slot for this doctor, in minutes. Used to turn a doctor_availability window into discrete slots.';
