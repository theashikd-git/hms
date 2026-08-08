-- =====================================================================
-- V29__receptionist_opd_diagnostics_permissions.sql
-- RECEPTIONIST's permission set (V7) predates the OPD and Diagnostics
-- billing modules (V18/V19) and was never updated - the sidebar/dashboard
-- have always shown Receptionist as having access to Registration, OPD,
-- and Diagnostics, but every OPD/Diagnostics billing endpoint requires
-- BILLING_MANAGE/DIAGNOSTIC_MANAGE, which the role never held, so opening
-- them 403'd with "Access is denied" the moment any actual action was
-- taken. PATIENT_UPDATE was the same kind of gap for Registration's own
-- "Edit Registration" flow.
--
-- Grants RECEPTIONIST what its visible nav access already promised:
-- PATIENT_UPDATE, BILLING_MANAGE, DIAGNOSTIC_MANAGE.
-- =====================================================================

INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM identity.roles r
JOIN identity.permissions p
  ON p.code IN ('PATIENT_UPDATE', 'BILLING_MANAGE', 'DIAGNOSTIC_MANAGE')
WHERE r.name = 'RECEPTIONIST'
ON CONFLICT (role_id, permission_id) DO NOTHING;
