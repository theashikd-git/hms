-- File: hms-backend/src/main/resources/db/migration/V18__opd_billing.sql
-- =====================================================================
-- V18__opd_billing.sql
--   New billing schema backing the OPD (Outdoor) Billing module:
--     - marketers        : admin-managed referral-source list (bill-level,
--                           not a patient attribute - a patient can be
--                           referred differently on different visits).
--     - cash_registers   : one open register per cashier at a time
--                           (ux_cash_registers_one_open_per_user, keyed off
--                           created_by - the JWT-authenticated user who
--                           opened it, same as every other AuditableEntity
--                           audit column, no separate user_id column needed).
--     - opd_bills        : one row per confirmed OPD bill. bill_no is a
--                           plain globally-unique sequential integer (same
--                           pattern as appointments.app_id, V15) - shown to
--                           staff/patients instead of the internal UUID.
--                           patient_id is a plain FK (no JPA relationship),
--                           same cross-bounded-context style as
--                           appointments.patient_id (V4).
--     - opd_bill_items   : line items. doctor_id is set when the line is a
--                           doctor consultation (auto-priced from
--                           scheduling.doctors.outdoor_fee - "we already
--                           give the opd/ipd service charge there"); null
--                           for a freeform manual line item.
--     - refund_requests  : cashier-initiated, admin-approved. requested_by/
--                           reviewed_by are createdBy/updatedBy (no separate
--                           columns needed - same reasoning as cash_registers).
-- =====================================================================

CREATE SCHEMA IF NOT EXISTS billing;

CREATE SEQUENCE billing.bill_no_seq;

CREATE TABLE billing.marketers (
    id         uuid        NOT NULL DEFAULT gen_random_uuid(),
    name       text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_by uuid,
    active     boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_marketers      PRIMARY KEY (id),
    CONSTRAINT ux_marketers_name UNIQUE (name)
);

CREATE TABLE billing.cash_registers (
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
    CONSTRAINT pk_cash_registers     PRIMARY KEY (id),
    CONSTRAINT ck_cash_registers_status CHECK (status IN ('open','closed'))
);
-- A cashier can only have one register open at a time.
CREATE UNIQUE INDEX ux_cash_registers_one_open_per_user ON billing.cash_registers (created_by) WHERE (status = 'open');

CREATE TABLE billing.opd_bills (
    id             uuid        NOT NULL DEFAULT gen_random_uuid(),
    bill_no        bigint      NOT NULL DEFAULT nextval('billing.bill_no_seq'),
    patient_id     uuid        NOT NULL,
    register_id    uuid        NOT NULL,
    marketer_id    uuid,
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
    CONSTRAINT pk_opd_bills         PRIMARY KEY (id),
    CONSTRAINT ux_opd_bills_bill_no UNIQUE (bill_no),
    CONSTRAINT fk_opd_bills_patient  FOREIGN KEY (patient_id) REFERENCES patient.patients (id),
    CONSTRAINT fk_opd_bills_register FOREIGN KEY (register_id) REFERENCES billing.cash_registers (id),
    CONSTRAINT fk_opd_bills_marketer FOREIGN KEY (marketer_id) REFERENCES billing.marketers (id),
    CONSTRAINT ck_opd_bills_status CHECK (status IN ('confirmed','refunded','partially_refunded'))
);
CREATE INDEX ix_opd_bills_patient_id  ON billing.opd_bills (patient_id);
CREATE INDEX ix_opd_bills_register_id ON billing.opd_bills (register_id);

CREATE TABLE billing.opd_bill_items (
    id          uuid        NOT NULL DEFAULT gen_random_uuid(),
    bill_id     uuid        NOT NULL,
    doctor_id   uuid,
    description text        NOT NULL,
    unit_price  numeric(12,2) NOT NULL DEFAULT 0,
    quantity    integer     NOT NULL DEFAULT 1,
    line_total  numeric(12,2) NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    created_by  uuid,
    updated_by  uuid,
    active      boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_opd_bill_items       PRIMARY KEY (id),
    CONSTRAINT fk_opd_bill_items_bill   FOREIGN KEY (bill_id) REFERENCES billing.opd_bills (id),
    CONSTRAINT fk_opd_bill_items_doctor FOREIGN KEY (doctor_id) REFERENCES scheduling.doctors (id),
    CONSTRAINT ck_opd_bill_items_qty CHECK (quantity > 0)
);
CREATE INDEX ix_opd_bill_items_bill_id ON billing.opd_bill_items (bill_id);

CREATE TABLE billing.refund_requests (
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
    CONSTRAINT pk_refund_requests     PRIMARY KEY (id),
    CONSTRAINT fk_refund_requests_bill FOREIGN KEY (bill_id) REFERENCES billing.opd_bills (id),
    CONSTRAINT ck_refund_requests_status CHECK (status IN ('pending','approved','rejected'))
);
CREATE INDEX ix_refund_requests_bill_id ON billing.refund_requests (bill_id);

GRANT USAGE ON SCHEMA billing TO hms_app;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA billing TO hms_app;
GRANT USAGE ON SCHEMA scheduling TO hms_app;
GRANT SELECT ON scheduling.doctors TO hms_app;

-- Permissions: BILLING_MANAGE already exists (V7) and SUPER_ADMIN/ADMIN
-- already have it from V7's cross-join - just extend it to RECEPTIONIST
-- (the actual OPD cashier role: billing entry, cash register, daily
-- summary, raising a refund request). BILLING_ADMIN is new, admin-only:
-- managing the Marketer list and approving/rejecting refund requests.
INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM identity.roles r
JOIN identity.permissions p ON p.code = 'BILLING_MANAGE'
WHERE r.name = 'RECEPTIONIST'
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO identity.permissions (code, description) VALUES
    ('BILLING_ADMIN', 'Manage billing master data (marketers) and approve/reject OPD refund requests')
ON CONFLICT (code) DO NOTHING;

INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM identity.roles r
JOIN identity.permissions p ON p.code = 'BILLING_ADMIN'
WHERE r.name IN ('SUPER_ADMIN', 'ADMIN')
ON CONFLICT (role_id, permission_id) DO NOTHING;

COMMENT ON TABLE billing.marketers        IS 'Admin-managed referral-source list, selectable on an OPD bill.';
COMMENT ON TABLE billing.cash_registers   IS 'One open register per cashier (created_by) at a time - billing entries require an open register.';
COMMENT ON TABLE billing.opd_bills        IS 'Confirmed OPD bills. bill_no is the friendly sequential id shown to staff.';
COMMENT ON TABLE billing.opd_bill_items   IS 'Line items on an OPD bill - doctor_id set for a consultation charge (priced from doctors.outdoor_fee), null for a manual line item.';
COMMENT ON TABLE billing.refund_requests  IS 'Cashier-initiated, admin-approved refund workflow. On approval the amount is deducted from the cashier''s register (cash_registers.total_refunded) and the bill status becomes refunded.';
