-- File: hms-backend/src/main/resources/db/migration/V23__front_desk_call_center_roles.sql
-- =====================================================================
-- V23__front_desk_call_center_roles.sql
--   Two new, narrower roles, per explicit user request: "make a easy role
--   for the Front Desk and Receptionist (registration, Opd, Diagnosis),
--   Call Center (Appointment), then add another for super admin and
--   Admin" - SUPER_ADMIN/ADMIN already exist (V7) with every permission,
--   so nothing more is needed for those two; this migration only adds:
--
--   FRONT_DESK  - registration + OPD billing + diagnostics billing, but
--                 deliberately NOT appointment booking (that's Call
--                 Center's job now).
--   CALL_CENTER - appointment booking only, plus the minimum patient
--                 permissions the booking screen's own "search by contact /
--                 create patient inline" flow needs (same flow OPD/
--                 Diagnostics use) - without these the Call Center role
--                 couldn't complete a booking for a new caller.
--
--   No new permission codes - both roles are mapped to permissions that
--   already exist (PATIENT_CREATE/VIEW/UPDATE, BILLING_MANAGE,
--   DIAGNOSTIC_MANAGE, APPOINTMENT_MANAGE), so RECEPTIONIST (which already
--   holds a superset of both) is left untouched for backward compatibility
--   with any users already assigned to it.
-- =====================================================================

INSERT INTO identity.roles (name, is_system, description) VALUES
    ('FRONT_DESK',  true, 'Front Desk / Receptionist - registration, OPD billing, diagnostics billing'),
    ('CALL_CENTER', true, 'Call Center - books and manages appointments')
ON CONFLICT (name) DO NOTHING;

-- FRONT_DESK: Registration (create/view/edit) + OPD billing + Diagnostics billing.
INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM identity.roles r
JOIN identity.permissions p
  ON p.code IN ('PATIENT_CREATE', 'PATIENT_VIEW', 'PATIENT_UPDATE', 'BILLING_MANAGE', 'DIAGNOSTIC_MANAGE')
WHERE r.name = 'FRONT_DESK'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- CALL_CENTER: Appointment booking, plus the patient lookup/inline-create
-- the booking screen's own Contact-search relies on.
INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM identity.roles r
JOIN identity.permissions p
  ON p.code IN ('APPOINTMENT_MANAGE', 'PATIENT_CREATE', 'PATIENT_VIEW')
WHERE r.name = 'CALL_CENTER'
ON CONFLICT (role_id, permission_id) DO NOTHING;
