-- File: hms-backend/src/main/resources/db/migration/V22__activity_log.sql
-- =====================================================================
-- V22__activity_log.sql
--   System-wide Activity Log, per explicit user request: "record all the
--   things, like anything they change" - every create/edit/void action
--   across every module (Registration, Appointments, OPD Billing,
--   Diagnostics Billing, Billing & Account, Admin) writes one row here.
--
--   Extends the audit.audit_logs table already laid out in V2 (module,
--   action, user_id, created_at existed but were never written to by any
--   Java code) rather than creating a parallel table - reuses created_at
--   as the "when this happened" timestamp (mapped to Java field
--   occurredAt) and user_id as
--   "who performed this" (mapped to Java field performedBy) and adds the
--   columns the user's requested search bar and Log column need:
--     - log_detail:   the human-readable detail - entered fields on
--                      create, a field-by-field diff on edit.
--     - patient_id/patient_number: denormalized HID (patient_number never
--                      changes once assigned - see the HID master-identity
--                      pattern used by every other module) so a search by
--                      HID doesn't need to join every module's tables.
--     - opd_bill_no/diag_id: same denormalization for OPD ID / DIAG ID
--                      search.
-- =====================================================================

ALTER TABLE audit.audit_logs
    ADD COLUMN log_detail    text,
    ADD COLUMN patient_id    uuid,
    ADD COLUMN patient_number text,
    ADD COLUMN opd_bill_no   bigint,
    ADD COLUMN diag_id       bigint;

CREATE INDEX ix_audit_logs_patient_number ON audit.audit_logs (patient_number);
CREATE INDEX ix_audit_logs_opd_bill_no    ON audit.audit_logs (opd_bill_no);
CREATE INDEX ix_audit_logs_diag_id        ON audit.audit_logs (diag_id);

-- V2 only granted INSERT on the audit schema (write-only, by design, for an
-- append-only log) - the Activity Log screen needs to read it too.
GRANT SELECT ON audit.audit_logs TO hms_app;

INSERT INTO identity.permissions (code, description) VALUES
    ('AUDIT_LOG_VIEW', 'View the system-wide Activity Log')
ON CONFLICT (code) DO NOTHING;

INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM identity.roles r
CROSS JOIN identity.permissions p
WHERE r.name IN ('SUPER_ADMIN', 'ADMIN') AND p.code = 'AUDIT_LOG_VIEW'
ON CONFLICT (role_id, permission_id) DO NOTHING;

COMMENT ON COLUMN audit.audit_logs.log_detail IS 'Human-readable detail: entered fields on create, "Field changed from ''X'' to ''Y''; ..." on edit.';
COMMENT ON COLUMN audit.audit_logs.user_id IS 'Who performed the action (identity.users.id) - mapped to Java field performedBy; resolved to a display Name at query time, not denormalized, so a later name change is reflected.';
