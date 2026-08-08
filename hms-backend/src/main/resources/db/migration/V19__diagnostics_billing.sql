-- File: hms-backend/src/main/resources/db/migration/V19__diagnostics_billing.sql
-- =====================================================================
-- V19__diagnostics_billing.sql
--   New billing schema backing the Diagnostics (Lab/Imaging) Billing
--   module - a near-exact structural mirror of billing.* (V18), except
--   line items are priced from an admin-managed Test catalog instead of
--   a doctor's fee (there is no doctor on a diagnostics bill):
--     - diagnostic_tests : admin-managed test catalog (name + price),
--                           selectable when adding a line item. Owned by
--                           this module (not scheduling.doctors) since a
--                           diagnostics bill has no doctor at all.
--     - cash_registers    : one open register per cashier at a time - a
--                           SEPARATE register from billing.cash_registers
--                           (OPD), per explicit decision: Diagnostics gets
--                           its own open/close/count cycle, not shared
--                           with OPD.
--     - diag_bills        : one row per confirmed diagnostics bill.
--                           diag_id is a plain globally-unique sequential
--                           integer (same pattern as billing.opd_bills.bill_no,
--                           appointments.app_id) - shown to staff instead
--                           of the internal UUID. patient_id is a plain FK
--                           (no JPA relationship), same cross-module style
--                           as billing.opd_bills.patient_id.
--     - diag_bill_items   : line items. test_id IS a real FK+relationship
--                           (not a plain UUID) since diagnostic_tests lives
--                           in this SAME module - unlike billing.opd_bill_items.doctor_id
--                           (cross-module to scheduling, hence plain UUID there).
--     - refund_requests   : cashier-initiated, admin-approved - identical
--                           workflow shape to billing.refund_requests, own
--                           table so Diagnostics refunds are reviewed
--                           separately from OPD refunds (Admin gets two
--                           tabs: "Refund, OPD" and "Refund, Diagnostics").
-- =====================================================================

CREATE SCHEMA IF NOT EXISTS diagnostics;

CREATE SEQUENCE diagnostics.diag_id_seq;

CREATE TABLE diagnostics.diagnostic_tests (
    id         uuid        NOT NULL DEFAULT gen_random_uuid(),
    name       text        NOT NULL,
    price      numeric(12,2) NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_by uuid,
    active     boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_diagnostic_tests      PRIMARY KEY (id),
    CONSTRAINT ux_diagnostic_tests_name UNIQUE (name)
);

CREATE TABLE diagnostics.cash_registers (
    id              uuid        NOT NULL DEFAULT gen_random_uuid(),
    opened_at       timestamptz NOT NULL DEFAULT now(),
    opening_balance numeric(12,2) NOT NULL DEFAULT 0,
    closed_at       timestamptz,
    closing_balance numeric(12,2),
    total_collected numeric(12,2),
    total_refunded  numeric(12,2),
    status          text        NOT NULL DEFAULT 'open',
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now(),
    created_by      uuid,
    updated_by      uuid,
    active          boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_diag_cash_registers     PRIMARY KEY (id),
    CONSTRAINT ck_diag_cash_registers_status CHECK (status IN ('open','closed'))
);
-- A cashier can only have one Diagnostics register open at a time - a
-- SEPARATE constraint from billing's own one, since these are different
-- tables (a cashier could in principle have one OPD register and one
-- Diagnostics register open simultaneously, per the "own separate
-- register" decision).
CREATE UNIQUE INDEX ux_diag_cash_registers_one_open_per_user ON diagnostics.cash_registers (created_by) WHERE (status = 'open');

CREATE TABLE diagnostics.diag_bills (
    id             uuid        NOT NULL DEFAULT gen_random_uuid(),
    diag_id        bigint      NOT NULL DEFAULT nextval('diagnostics.diag_id_seq'),
    patient_id     uuid        NOT NULL,
    register_id    uuid        NOT NULL,
    sub_total      numeric(12,2) NOT NULL DEFAULT 0,
    discount       numeric(12,2) NOT NULL DEFAULT 0,
    net_payable    numeric(12,2) NOT NULL DEFAULT 0,
    payment_method text        NOT NULL DEFAULT 'cash',
    cash_received  numeric(12,2) NOT NULL DEFAULT 0,
    change_amount  numeric(12,2) NOT NULL DEFAULT 0,
    status         text        NOT NULL DEFAULT 'confirmed',
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now(),
    created_by     uuid,
    updated_by     uuid,
    active         boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_diag_bills         PRIMARY KEY (id),
    CONSTRAINT ux_diag_bills_diag_id UNIQUE (diag_id),
    CONSTRAINT fk_diag_bills_patient  FOREIGN KEY (patient_id) REFERENCES patient.patients (id),
    CONSTRAINT fk_diag_bills_register FOREIGN KEY (register_id) REFERENCES diagnostics.cash_registers (id),
    CONSTRAINT ck_diag_bills_status CHECK (status IN ('confirmed','refunded','partially_refunded'))
);
CREATE INDEX ix_diag_bills_patient_id  ON diagnostics.diag_bills (patient_id);
CREATE INDEX ix_diag_bills_register_id ON diagnostics.diag_bills (register_id);

CREATE TABLE diagnostics.diag_bill_items (
    id          uuid        NOT NULL DEFAULT gen_random_uuid(),
    bill_id     uuid        NOT NULL,
    test_id     uuid        NOT NULL,
    description text        NOT NULL,
    unit_price  numeric(12,2) NOT NULL DEFAULT 0,
    quantity    integer     NOT NULL DEFAULT 1,
    line_total  numeric(12,2) NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    created_by  uuid,
    updated_by  uuid,
    active      boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_diag_bill_items     PRIMARY KEY (id),
    CONSTRAINT fk_diag_bill_items_bill FOREIGN KEY (bill_id) REFERENCES diagnostics.diag_bills (id),
    CONSTRAINT fk_diag_bill_items_test FOREIGN KEY (test_id) REFERENCES diagnostics.diagnostic_tests (id),
    CONSTRAINT ck_diag_bill_items_qty CHECK (quantity > 0)
);
CREATE INDEX ix_diag_bill_items_bill_id ON diagnostics.diag_bill_items (bill_id);

CREATE TABLE diagnostics.refund_requests (
    id               uuid        NOT NULL DEFAULT gen_random_uuid(),
    bill_id          uuid        NOT NULL,
    requested_amount numeric(12,2) NOT NULL,
    reason           text        NOT NULL,
    status           text        NOT NULL DEFAULT 'pending',
    review_note      text,
    created_at       timestamptz NOT NULL DEFAULT now(),
    updated_at       timestamptz NOT NULL DEFAULT now(),
    created_by       uuid,
    updated_by       uuid,
    active           boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_diag_refund_requests     PRIMARY KEY (id),
    CONSTRAINT fk_diag_refund_requests_bill FOREIGN KEY (bill_id) REFERENCES diagnostics.diag_bills (id),
    CONSTRAINT ck_diag_refund_requests_status CHECK (status IN ('pending','approved','rejected'))
);
CREATE INDEX ix_diag_refund_requests_bill_id ON diagnostics.refund_requests (bill_id);

GRANT USAGE ON SCHEMA diagnostics TO hms_app;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA diagnostics TO hms_app;

-- Permissions: mirrors BILLING_MANAGE/BILLING_ADMIN exactly.
-- DIAGNOSTIC_MANAGE: day-to-day diagnostics billing (test entry, cash
-- register, daily summary, raising a refund request) - RECEPTIONIST +
-- SUPER_ADMIN/ADMIN (via V7's cross-join).
-- DIAGNOSTIC_ADMIN: admin-only - managing the Test catalog and
-- approving/rejecting Diagnostics refund requests.
INSERT INTO identity.permissions (code, description) VALUES
    ('DIAGNOSTIC_MANAGE', 'Run diagnostics billing: bill patients, manage own cash register, request refunds'),
    ('DIAGNOSTIC_ADMIN',  'Manage the diagnostic test catalog and approve/reject diagnostics refund requests')
ON CONFLICT (code) DO NOTHING;

INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM identity.roles r
JOIN identity.permissions p ON p.code = 'DIAGNOSTIC_MANAGE'
WHERE r.name = 'RECEPTIONIST'
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM identity.roles r
CROSS JOIN identity.permissions p
WHERE r.name IN ('SUPER_ADMIN', 'ADMIN') AND p.code IN ('DIAGNOSTIC_MANAGE', 'DIAGNOSTIC_ADMIN')
ON CONFLICT (role_id, permission_id) DO NOTHING;

COMMENT ON TABLE diagnostics.diagnostic_tests IS 'Admin-managed test catalog (name + price), selectable when billing an OPD-style diagnostics visit.';
COMMENT ON TABLE diagnostics.cash_registers   IS 'One open register per cashier (created_by) at a time - separate from billing.cash_registers (OPD).';
COMMENT ON TABLE diagnostics.diag_bills       IS 'Confirmed diagnostics bills. diag_id is the friendly sequential id shown to staff.';
COMMENT ON TABLE diagnostics.diag_bill_items  IS 'Line items on a diagnostics bill - test_id is a real FK (same module), unlike billing.opd_bill_items.doctor_id.';
COMMENT ON TABLE diagnostics.refund_requests  IS 'Cashier-initiated, admin-approved refund workflow for diagnostics bills - reviewed separately from OPD refunds.';
