-- =====================================================================
-- V7__identity_seed.sql
-- Default permissions, roles, role-permission mappings, and a seeded
-- administrator account so the system is usable on first boot.
--
--   Default login:  admin  /  Admin@12345
--   CHANGE THIS PASSWORD IMMEDIATELY IN ANY REAL ENVIRONMENT.
-- =====================================================================

INSERT INTO identity.permissions (code, description) VALUES
    ('USER_MANAGE',        'Create and manage users'),
    ('ROLE_MANAGE',        'Create and manage roles and permissions'),
    ('PATIENT_CREATE',     'Register patients'),
    ('PATIENT_VIEW',       'View patient records'),
    ('PATIENT_UPDATE',     'Update patient records'),
    ('APPOINTMENT_MANAGE', 'Book and manage appointments'),
    ('CLINICAL_MANAGE',    'Record clinical encounters, vitals, diagnoses, prescriptions'),
    ('BILLING_MANAGE',     'Manage invoices and payments'),
    ('REPORT_VIEW',        'View dashboards and reports')
ON CONFLICT (code) DO NOTHING;

INSERT INTO identity.roles (name, is_system, description) VALUES
    ('SUPER_ADMIN',  true, 'Full system access'),
    ('ADMIN',        true, 'Hospital administrator'),
    ('DOCTOR',       true, 'Clinician'),
    ('NURSE',        true, 'Nursing staff'),
    ('RECEPTIONIST', true, 'Front desk / registration')
ON CONFLICT (name) DO NOTHING;

-- SUPER_ADMIN and ADMIN get every permission.
INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM identity.roles r
CROSS JOIN identity.permissions p
WHERE r.name IN ('SUPER_ADMIN', 'ADMIN')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- DOCTOR: clinical + patient view/update + appointments.
INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM identity.roles r
JOIN identity.permissions p
  ON p.code IN ('PATIENT_VIEW','PATIENT_UPDATE','APPOINTMENT_MANAGE','CLINICAL_MANAGE')
WHERE r.name = 'DOCTOR'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- RECEPTIONIST: register patients + appointments.
INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM identity.roles r
JOIN identity.permissions p
  ON p.code IN ('PATIENT_CREATE','PATIENT_VIEW','APPOINTMENT_MANAGE')
WHERE r.name = 'RECEPTIONIST'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- NURSE: patient view + clinical (vitals).
INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM identity.roles r
JOIN identity.permissions p
  ON p.code IN ('PATIENT_VIEW','CLINICAL_MANAGE')
WHERE r.name = 'NURSE'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Seeded administrator (bcrypt hash of 'Admin@12345').
INSERT INTO identity.users (username, email, password_hash, status)
VALUES ('admin', 'admin@hms.local', '$2b$10$9Xn/A.Bjm4OvD4qrrrfaQOGD4iYg4b15zfdgpSPp4o3JFztEyFC3W', 'active')
ON CONFLICT (username) DO NOTHING;

INSERT INTO identity.user_roles (user_id, role_id)
SELECT u.id, r.id
FROM identity.users u
JOIN identity.roles r ON r.name = 'ADMIN'
WHERE u.username = 'admin'
ON CONFLICT (user_id, role_id) DO NOTHING;
