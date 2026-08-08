-- =====================================================
-- V6__clinical_core_patch.sql
-- HMS Clinical Missing Improvements (patch for V5__clinical_core.sql)
-- PostgreSQL 16
-- Renamed from "V5__..._patch" to V6 so Flyway does not see a duplicate
-- version 5. Applies after V1..V5. Idempotent where possible.
-- =====================================================

-- ---------------------------------------------------------------------
-- 1. updated_at automation
-- ---------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS shared;

CREATE OR REPLACE FUNCTION shared.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION shared.set_updated_at() IS 'BEFORE UPDATE trigger function: sets updated_at = now() on every row update.';

-- Ownership hardening for the trigger function (see also section 8)
ALTER FUNCTION shared.set_updated_at() OWNER TO clinical_owner;

DROP TRIGGER IF EXISTS tr_encounters_set_updated_at ON clinical.encounters;
CREATE TRIGGER tr_encounters_set_updated_at
    BEFORE UPDATE ON clinical.encounters
    FOR EACH ROW EXECUTE FUNCTION shared.set_updated_at();

DROP TRIGGER IF EXISTS tr_opd_consultations_set_updated_at ON clinical.opd_consultations;
CREATE TRIGGER tr_opd_consultations_set_updated_at
    BEFORE UPDATE ON clinical.opd_consultations
    FOR EACH ROW EXECUTE FUNCTION shared.set_updated_at();

DROP TRIGGER IF EXISTS tr_vitals_set_updated_at ON clinical.vitals;
CREATE TRIGGER tr_vitals_set_updated_at
    BEFORE UPDATE ON clinical.vitals
    FOR EACH ROW EXECUTE FUNCTION shared.set_updated_at();

DROP TRIGGER IF EXISTS tr_diagnoses_set_updated_at ON clinical.diagnoses;
CREATE TRIGGER tr_diagnoses_set_updated_at
    BEFORE UPDATE ON clinical.diagnoses
    FOR EACH ROW EXECUTE FUNCTION shared.set_updated_at();

DROP TRIGGER IF EXISTS tr_prescriptions_set_updated_at ON clinical.prescriptions;
CREATE TRIGGER tr_prescriptions_set_updated_at
    BEFORE UPDATE ON clinical.prescriptions
    FOR EACH ROW EXECUTE FUNCTION shared.set_updated_at();

DROP TRIGGER IF EXISTS tr_prescription_items_set_updated_at ON clinical.prescription_items;
CREATE TRIGGER tr_prescription_items_set_updated_at
    BEFORE UPDATE ON clinical.prescription_items
    FOR EACH ROW EXECUTE FUNCTION shared.set_updated_at();

DROP TRIGGER IF EXISTS tr_clinical_orders_set_updated_at ON clinical.clinical_orders;
CREATE TRIGGER tr_clinical_orders_set_updated_at
    BEFORE UPDATE ON clinical.clinical_orders
    FOR EACH ROW EXECUTE FUNCTION shared.set_updated_at();

-- ---------------------------------------------------------------------
-- 2. Soft-delete support indexes (partial, active rows only)
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS ix_encounters_active
    ON clinical.encounters (status) WHERE active = true;

CREATE INDEX IF NOT EXISTS ix_prescriptions_active
    ON clinical.prescriptions (patient_id) WHERE active = true;

CREATE INDEX IF NOT EXISTS ix_clinical_orders_active
    ON clinical.clinical_orders (status) WHERE active = true;

CREATE INDEX IF NOT EXISTS ix_opd_consultations_active
    ON clinical.opd_consultations (encounter_id) WHERE active = true;

-- ---------------------------------------------------------------------
-- 3. Additional clinical performance indexes (partial)
-- ---------------------------------------------------------------------
-- Open encounters by doctor
CREATE INDEX IF NOT EXISTS ix_encounters_doctor_open
    ON clinical.encounters (doctor_id, started_at DESC)
    WHERE status = 'open' AND active = true;

-- Patient clinical timeline (active only)
CREATE INDEX IF NOT EXISTS ix_encounters_patient_timeline
    ON clinical.encounters (patient_id, started_at DESC)
    WHERE active = true;

-- ---------------------------------------------------------------------
-- 4. Prescription / encounter patient-consistency protection
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION clinical.check_prescription_patient()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    v_encounter_patient uuid;
BEGIN
    SELECT patient_id INTO v_encounter_patient
    FROM clinical.encounters
    WHERE id = NEW.encounter_id;

    IF v_encounter_patient IS NULL THEN
        RAISE EXCEPTION 'Encounter % does not exist for prescription', NEW.encounter_id
            USING ERRCODE = 'foreign_key_violation';
    END IF;

    IF NEW.patient_id IS DISTINCT FROM v_encounter_patient THEN
        RAISE EXCEPTION 'Prescription patient_id (%) must match encounter patient_id (%)',
            NEW.patient_id, v_encounter_patient
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION clinical.check_prescription_patient() IS 'Ensures a prescription''s patient_id always equals the parent encounter''s patient_id.';

ALTER FUNCTION clinical.check_prescription_patient() OWNER TO clinical_owner;

DROP TRIGGER IF EXISTS tr_prescriptions_patient_consistency ON clinical.prescriptions;
CREATE TRIGGER tr_prescriptions_patient_consistency
    BEFORE INSERT OR UPDATE ON clinical.prescriptions
    FOR EACH ROW EXECUTE FUNCTION clinical.check_prescription_patient();

-- ---------------------------------------------------------------------
-- 5. Clinical order status alignment (CREATED/SENT/COMPLETED/CANCELLED
--    -> requested/sent/completed/cancelled)
-- ---------------------------------------------------------------------
ALTER TABLE clinical.clinical_orders
    DROP CONSTRAINT IF EXISTS ck_clinical_orders_status;

-- migrate any existing data to the new vocabulary
UPDATE clinical.clinical_orders
   SET status = CASE status
                    WHEN 'CREATED'   THEN 'requested'
                    WHEN 'SENT'      THEN 'sent'
                    WHEN 'COMPLETED' THEN 'completed'
                    WHEN 'CANCELLED' THEN 'cancelled'
                    ELSE status
                END
 WHERE status IN ('CREATED','SENT','COMPLETED','CANCELLED');

ALTER TABLE clinical.clinical_orders
    ALTER COLUMN status SET DEFAULT 'requested';

ALTER TABLE clinical.clinical_orders
    ADD CONSTRAINT ck_clinical_orders_status
    CHECK (status IN ('requested','sent','completed','cancelled'));

-- ---------------------------------------------------------------------
-- 6. Data-quality constraints on vitals
-- ---------------------------------------------------------------------
ALTER TABLE clinical.vitals
    DROP CONSTRAINT IF EXISTS ck_vitals_temperature;
ALTER TABLE clinical.vitals
    ADD CONSTRAINT ck_vitals_temperature
    CHECK (temperature IS NULL OR temperature BETWEEN 20 AND 50);

ALTER TABLE clinical.vitals
    DROP CONSTRAINT IF EXISTS ck_vitals_respiratory_rate;
ALTER TABLE clinical.vitals
    ADD CONSTRAINT ck_vitals_respiratory_rate
    CHECK (respiratory_rate IS NULL OR respiratory_rate >= 0);

-- ---------------------------------------------------------------------
-- 7. Security privilege correction (soft delete -> no DELETE for app)
-- ---------------------------------------------------------------------
REVOKE DELETE ON ALL TABLES IN SCHEMA clinical FROM hms_app;
GRANT  SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA clinical TO hms_app;

-- future clinical tables automatically follow the same security model.
-- covers tables created by the migration role and by clinical_owner.
ALTER DEFAULT PRIVILEGES IN SCHEMA clinical
    GRANT SELECT, INSERT, UPDATE ON TABLES TO hms_app;
ALTER DEFAULT PRIVILEGES FOR ROLE clinical_owner IN SCHEMA clinical
    GRANT SELECT, INSERT, UPDATE ON TABLES TO hms_app;

-- ---------------------------------------------------------------------
-- 8. Ownership hardening
-- ---------------------------------------------------------------------
ALTER TABLE clinical.encounters          OWNER TO clinical_owner;
ALTER TABLE clinical.opd_consultations   OWNER TO clinical_owner;
ALTER TABLE clinical.vitals              OWNER TO clinical_owner;
ALTER TABLE clinical.diagnoses           OWNER TO clinical_owner;
ALTER TABLE clinical.prescriptions       OWNER TO clinical_owner;
ALTER TABLE clinical.prescription_items  OWNER TO clinical_owner;
ALTER TABLE clinical.clinical_orders     OWNER TO clinical_owner;

-- ---------------------------------------------------------------------
-- 9. Documentation comments
-- ---------------------------------------------------------------------
COMMENT ON TABLE clinical.clinical_orders IS
    'Parent diagnostic order raised from an encounter; consumed downstream by the Laboratory and Radiology modules (later migrations) which reference these orders.';

COMMENT ON COLUMN clinical.prescription_items.medicine_ref IS
    'Optional soft reference to a pharmacy medicine id. No foreign key is defined on purpose: Pharmacy is a separate bounded context and cross-context integrity is handled at the application/service layer, not by a database FK.';
