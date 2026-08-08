-- File: hms-backend/src/main/resources/db/migration/V20__cash_handover_receiving.sql
-- =====================================================================
-- V20__cash_handover_receiving.sql
--   Billing & Account module's cash-handover receiving workflow, per
--   explicit user request: when a cashier closes their OPD or Diagnostics
--   cash register, the counted cash is physically handed to Billing &
--   Account - this migration adds the columns needed to record that
--   hand-off being received (received_at/received_by/received_amount/
--   received_note) on BOTH billing.cash_registers (OPD) and
--   diagnostics.cash_registers, kept as separate columns on each table
--   (not a shared table) for the same reason those two cash_registers
--   tables are themselves separate - OPD and Diagnostics have fully
--   independent register lifecycles.
--
--   Deliberately reuses the existing status='closed' value rather than
--   introducing a third status - a closed register is "pending handover"
--   when received_at IS NULL, and "received" once it's set. This keeps
--   every existing status='closed' check elsewhere unaffected.
--
--   The blocking rule ("without receiving the previous money the same
--   user can't open the cash again") is enforced in application code
--   (CashRegisterService.open() / DiagCashRegisterService.open()), not a
--   DB constraint, since it needs a friendly error message rather than a
--   raw constraint violation.
-- =====================================================================

ALTER TABLE billing.cash_registers
    ADD COLUMN received_at     timestamptz,
    ADD COLUMN received_amount numeric(12,2),
    ADD COLUMN received_by     uuid,
    ADD COLUMN received_note   text;

ALTER TABLE diagnostics.cash_registers
    ADD COLUMN received_at     timestamptz,
    ADD COLUMN received_amount numeric(12,2),
    ADD COLUMN received_by     uuid,
    ADD COLUMN received_note   text;

-- BILLING_ACCOUNT_MANAGE: a new, dedicated permission (not reusing
-- BILLING_ADMIN/DIAGNOSTIC_ADMIN) so cash-handover receiving can in
-- future be assigned to Billing & Account staff specifically without
-- granting them OPD/Diagnostics admin rights. Granted to SUPER_ADMIN/ADMIN
-- by default for now, same seeding pattern as every other module permission.
INSERT INTO identity.permissions (code, description) VALUES
    ('BILLING_ACCOUNT_MANAGE', 'Receive OPD and Diagnostics cash handovers in the Billing & Account module')
ON CONFLICT (code) DO NOTHING;

INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM identity.roles r
CROSS JOIN identity.permissions p
WHERE r.name IN ('SUPER_ADMIN', 'ADMIN') AND p.code = 'BILLING_ACCOUNT_MANAGE'
ON CONFLICT (role_id, permission_id) DO NOTHING;

COMMENT ON COLUMN billing.cash_registers.received_at IS 'When Billing & Account received this closed register''s cash. NULL = still pending handover; the cashier cannot open a new register while this is NULL.';
COMMENT ON COLUMN diagnostics.cash_registers.received_at IS 'When Billing & Account received this closed register''s cash. NULL = still pending handover; the cashier cannot open a new register while this is NULL.';
