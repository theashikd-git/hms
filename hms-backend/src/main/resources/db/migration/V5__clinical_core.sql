-- =====================================================================
-- V5__clinical_core.sql
-- Hospital Management System (HMS)
-- Bounded context : clinical  (Shared Encounter, OPD, Vitals, Diagnosis,
--                              Prescription, Clinical Orders)
-- Engine          : PostgreSQL 16
-- Runs after      : V1 foundation, V2 identity_audit, V3 patient_management,
--                   V4 scheduling_management
-- Excludes        : IPD, Emergency, ICU, Operation Theatre (later migrations)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Roles (idempotent guards; created in V1, ensured here)
-- ---------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'clinical_owner') THEN
        CREATE ROLE clinical_owner NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hms_app') THEN
        CREATE ROLE hms_app NOLOGIN;
    END IF;
END
$$;

-- ---------------------------------------------------------------------
-- 2. Schema
-- ---------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS clinical AUTHORIZATION clinical_owner;

-- ---------------------------------------------------------------------
-- 3. Tables
-- ---------------------------------------------------------------------

-- 3.1 encounters ------------------------------------------------------
CREATE TABLE clinical.encounters (
    id          uuid        NOT NULL DEFAULT gen_random_uuid(),
    patient_id  uuid        NOT NULL,
    type        text        NOT NULL,
    doctor_id   uuid,
    started_at  timestamptz NOT NULL,
    ended_at    timestamptz,
    status      text        NOT NULL DEFAULT 'open',
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    created_by  uuid,
    updated_by  uuid,
    active      boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_encounters            PRIMARY KEY (id),
    CONSTRAINT fk_encounters_patient    FOREIGN KEY (patient_id)
        REFERENCES patient.patients (id)   ON DELETE RESTRICT,
    CONSTRAINT fk_encounters_doctor     FOREIGN KEY (doctor_id)
        REFERENCES scheduling.doctors (id) ON DELETE RESTRICT,
    CONSTRAINT fk_encounters_created_by FOREIGN KEY (created_by)
        REFERENCES identity.users (id)     ON DELETE RESTRICT,
    CONSTRAINT fk_encounters_updated_by FOREIGN KEY (updated_by)
        REFERENCES identity.users (id)     ON DELETE RESTRICT,
    CONSTRAINT ck_encounters_type       CHECK (type IN ('OPD','IPD','EMERGENCY','ICU','SURGERY')),
    CONSTRAINT ck_encounters_status     CHECK (status IN ('open','closed')),
    CONSTRAINT ck_encounters_ended_at   CHECK (ended_at IS NULL OR ended_at > started_at)
);

-- 3.2 opd_consultations ----------------------------------------------
CREATE TABLE clinical.opd_consultations (
    id             uuid        NOT NULL DEFAULT gen_random_uuid(),
    encounter_id   uuid        NOT NULL,
    symptoms       text,
    treatment_plan text,
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now(),
    created_by     uuid,
    updated_by     uuid,
    active         boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_opd_consultations             PRIMARY KEY (id),
    CONSTRAINT ux_opd_consultations_encounter_id UNIQUE (encounter_id),
    CONSTRAINT fk_opd_consultations_encounter   FOREIGN KEY (encounter_id)
        REFERENCES clinical.encounters (id) ON DELETE RESTRICT,
    CONSTRAINT fk_opd_consultations_created_by  FOREIGN KEY (created_by)
        REFERENCES identity.users (id)      ON DELETE RESTRICT,
    CONSTRAINT fk_opd_consultations_updated_by  FOREIGN KEY (updated_by)
        REFERENCES identity.users (id)      ON DELETE RESTRICT
);

-- 3.3 vitals ----------------------------------------------------------
CREATE TABLE clinical.vitals (
    id               uuid          NOT NULL DEFAULT gen_random_uuid(),
    encounter_id     uuid          NOT NULL,
    recorded_at      timestamptz   NOT NULL,
    temperature      numeric(5,2),
    pulse            integer,
    blood_pressure   text,
    spo2             integer,
    respiratory_rate integer,
    created_at       timestamptz   NOT NULL DEFAULT now(),
    updated_at       timestamptz   NOT NULL DEFAULT now(),
    created_by       uuid,
    updated_by       uuid,
    active           boolean       NOT NULL DEFAULT true,
    CONSTRAINT pk_vitals             PRIMARY KEY (id),
    CONSTRAINT fk_vitals_encounter   FOREIGN KEY (encounter_id)
        REFERENCES clinical.encounters (id) ON DELETE RESTRICT,
    CONSTRAINT fk_vitals_created_by  FOREIGN KEY (created_by)
        REFERENCES identity.users (id)      ON DELETE RESTRICT,
    CONSTRAINT fk_vitals_updated_by  FOREIGN KEY (updated_by)
        REFERENCES identity.users (id)      ON DELETE RESTRICT,
    CONSTRAINT ck_vitals_pulse       CHECK (pulse IS NULL OR pulse >= 0),
    CONSTRAINT ck_vitals_spo2        CHECK (spo2 IS NULL OR (spo2 BETWEEN 0 AND 100))
);

-- 3.4 diagnoses -------------------------------------------------------
CREATE TABLE clinical.diagnoses (
    id           uuid        NOT NULL DEFAULT gen_random_uuid(),
    encounter_id uuid        NOT NULL,
    code         text,
    description  text        NOT NULL,
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now(),
    created_by   uuid,
    updated_by   uuid,
    active       boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_diagnoses            PRIMARY KEY (id),
    CONSTRAINT fk_diagnoses_encounter  FOREIGN KEY (encounter_id)
        REFERENCES clinical.encounters (id) ON DELETE RESTRICT,
    CONSTRAINT fk_diagnoses_created_by FOREIGN KEY (created_by)
        REFERENCES identity.users (id)      ON DELETE RESTRICT,
    CONSTRAINT fk_diagnoses_updated_by FOREIGN KEY (updated_by)
        REFERENCES identity.users (id)      ON DELETE RESTRICT
);

-- 3.5 prescriptions ---------------------------------------------------
CREATE TABLE clinical.prescriptions (
    id           uuid        NOT NULL DEFAULT gen_random_uuid(),
    encounter_id uuid        NOT NULL,
    patient_id   uuid        NOT NULL,
    notes        text,
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now(),
    created_by   uuid,
    updated_by   uuid,
    active       boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_prescriptions            PRIMARY KEY (id),
    CONSTRAINT fk_prescriptions_encounter  FOREIGN KEY (encounter_id)
        REFERENCES clinical.encounters (id) ON DELETE RESTRICT,
    CONSTRAINT fk_prescriptions_patient    FOREIGN KEY (patient_id)
        REFERENCES patient.patients (id)    ON DELETE RESTRICT,
    CONSTRAINT fk_prescriptions_created_by FOREIGN KEY (created_by)
        REFERENCES identity.users (id)      ON DELETE RESTRICT,
    CONSTRAINT fk_prescriptions_updated_by FOREIGN KEY (updated_by)
        REFERENCES identity.users (id)      ON DELETE RESTRICT
);

-- 3.6 prescription_items ---------------------------------------------
CREATE TABLE clinical.prescription_items (
    id              uuid        NOT NULL DEFAULT gen_random_uuid(),
    prescription_id uuid        NOT NULL,
    medicine_ref    uuid,
    medicine_name   text        NOT NULL,
    dose            text,
    frequency       text,
    duration        text,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now(),
    created_by      uuid,
    updated_by      uuid,
    active          boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_prescription_items               PRIMARY KEY (id),
    CONSTRAINT fk_prescription_items_prescription  FOREIGN KEY (prescription_id)
        REFERENCES clinical.prescriptions (id) ON DELETE RESTRICT,
    CONSTRAINT fk_prescription_items_created_by    FOREIGN KEY (created_by)
        REFERENCES identity.users (id)         ON DELETE RESTRICT,
    CONSTRAINT fk_prescription_items_updated_by    FOREIGN KEY (updated_by)
        REFERENCES identity.users (id)         ON DELETE RESTRICT
);

-- 3.7 clinical_orders -------------------------------------------------
CREATE TABLE clinical.clinical_orders (
    id           uuid        NOT NULL DEFAULT gen_random_uuid(),
    encounter_id uuid        NOT NULL,
    type         text        NOT NULL,
    status       text        NOT NULL DEFAULT 'CREATED',
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now(),
    created_by   uuid,
    updated_by   uuid,
    active       boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_clinical_orders            PRIMARY KEY (id),
    CONSTRAINT fk_clinical_orders_encounter  FOREIGN KEY (encounter_id)
        REFERENCES clinical.encounters (id) ON DELETE RESTRICT,
    CONSTRAINT fk_clinical_orders_created_by FOREIGN KEY (created_by)
        REFERENCES identity.users (id)      ON DELETE RESTRICT,
    CONSTRAINT fk_clinical_orders_updated_by FOREIGN KEY (updated_by)
        REFERENCES identity.users (id)      ON DELETE RESTRICT,
    CONSTRAINT ck_clinical_orders_type       CHECK (type IN ('LAB','RADIOLOGY')),
    CONSTRAINT ck_clinical_orders_status     CHECK (status IN ('CREATED','SENT','COMPLETED','CANCELLED'))
);

-- ---------------------------------------------------------------------
-- 4. Indexes  (every FK column is indexed)
-- ---------------------------------------------------------------------
-- encounters
CREATE INDEX ix_encounters_patient_id_started_at ON clinical.encounters (patient_id, started_at DESC);
CREATE INDEX ix_encounters_type                  ON clinical.encounters (type);
CREATE INDEX ix_encounters_doctor_id             ON clinical.encounters (doctor_id);
CREATE INDEX ix_encounters_created_by            ON clinical.encounters (created_by);
CREATE INDEX ix_encounters_updated_by            ON clinical.encounters (updated_by);
-- opd_consultations  (encounter_id covered by ux_opd_consultations_encounter_id)
CREATE INDEX ix_opd_consultations_created_by     ON clinical.opd_consultations (created_by);
CREATE INDEX ix_opd_consultations_updated_by     ON clinical.opd_consultations (updated_by);
-- vitals  (encounter_id covered by composite below, leftmost)
CREATE INDEX ix_vitals_encounter_id_recorded_at  ON clinical.vitals (encounter_id, recorded_at DESC);
CREATE INDEX ix_vitals_created_by                ON clinical.vitals (created_by);
CREATE INDEX ix_vitals_updated_by                ON clinical.vitals (updated_by);
-- diagnoses
CREATE INDEX ix_diagnoses_encounter_id           ON clinical.diagnoses (encounter_id);
CREATE INDEX ix_diagnoses_created_by             ON clinical.diagnoses (created_by);
CREATE INDEX ix_diagnoses_updated_by             ON clinical.diagnoses (updated_by);
-- prescriptions
CREATE INDEX ix_prescriptions_patient_id         ON clinical.prescriptions (patient_id);
CREATE INDEX ix_prescriptions_encounter_id       ON clinical.prescriptions (encounter_id);
CREATE INDEX ix_prescriptions_created_by         ON clinical.prescriptions (created_by);
CREATE INDEX ix_prescriptions_updated_by         ON clinical.prescriptions (updated_by);
-- prescription_items
CREATE INDEX ix_prescription_items_prescription_id ON clinical.prescription_items (prescription_id);
CREATE INDEX ix_prescription_items_created_by      ON clinical.prescription_items (created_by);
CREATE INDEX ix_prescription_items_updated_by      ON clinical.prescription_items (updated_by);
-- clinical_orders
CREATE INDEX ix_clinical_orders_encounter_id     ON clinical.clinical_orders (encounter_id);
CREATE INDEX ix_clinical_orders_status           ON clinical.clinical_orders (status);
CREATE INDEX ix_clinical_orders_created_by       ON clinical.clinical_orders (created_by);
CREATE INDEX ix_clinical_orders_updated_by       ON clinical.clinical_orders (updated_by);

-- ---------------------------------------------------------------------
-- 5. Security / grants
-- ---------------------------------------------------------------------
GRANT USAGE, CREATE  ON SCHEMA clinical                 TO clinical_owner;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA clinical   TO clinical_owner;

GRANT USAGE                          ON SCHEMA clinical               TO hms_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA clinical TO hms_app;

-- required cross-schema SELECT on reference tables only
GRANT USAGE ON SCHEMA patient    TO hms_app;
GRANT SELECT ON patient.patients TO hms_app;
GRANT USAGE ON SCHEMA scheduling TO hms_app;
GRANT SELECT ON scheduling.doctors TO hms_app;
GRANT USAGE ON SCHEMA identity   TO hms_app;
GRANT SELECT ON identity.users   TO hms_app;

-- ---------------------------------------------------------------------
-- 6. Documentation
-- ---------------------------------------------------------------------
COMMENT ON SCHEMA clinical IS 'Clinical Encounters bounded context (core): shared encounter, OPD, vitals, diagnoses, prescriptions, clinical orders.';

COMMENT ON TABLE  clinical.encounters            IS 'Central clinical episode; every OPD/IPD/Emergency/ICU/Surgery workflow attaches here.';
COMMENT ON COLUMN clinical.encounters.patient_id IS 'Patient the encounter belongs to.';
COMMENT ON COLUMN clinical.encounters.type       IS 'Encounter type: OPD, IPD, EMERGENCY, ICU, SURGERY.';
COMMENT ON COLUMN clinical.encounters.doctor_id  IS 'Attending doctor (optional).';
COMMENT ON COLUMN clinical.encounters.started_at IS 'Encounter start timestamp.';
COMMENT ON COLUMN clinical.encounters.ended_at   IS 'Encounter end timestamp; when set, must be after started_at.';
COMMENT ON COLUMN clinical.encounters.status     IS 'Encounter status: open or closed.';
COMMENT ON COLUMN clinical.encounters.active     IS 'Soft-delete flag; false = deactivated.';

COMMENT ON TABLE  clinical.opd_consultations               IS 'OPD consultation detail; one per encounter.';
COMMENT ON COLUMN clinical.opd_consultations.encounter_id  IS 'Owning encounter; unique (one consultation per encounter).';
COMMENT ON COLUMN clinical.opd_consultations.symptoms      IS 'Recorded symptoms.';
COMMENT ON COLUMN clinical.opd_consultations.treatment_plan IS 'Recorded treatment plan.';
COMMENT ON COLUMN clinical.opd_consultations.active        IS 'Soft-delete flag; false = deactivated.';

COMMENT ON TABLE  clinical.vitals                  IS 'Patient vital-sign measurements within an encounter.';
COMMENT ON COLUMN clinical.vitals.encounter_id     IS 'Owning encounter.';
COMMENT ON COLUMN clinical.vitals.recorded_at      IS 'Time the vitals were recorded.';
COMMENT ON COLUMN clinical.vitals.temperature      IS 'Body temperature.';
COMMENT ON COLUMN clinical.vitals.pulse            IS 'Pulse (beats per minute); must be >= 0.';
COMMENT ON COLUMN clinical.vitals.blood_pressure   IS 'Blood pressure, free text (e.g. 120/80).';
COMMENT ON COLUMN clinical.vitals.spo2             IS 'Oxygen saturation percentage; 0-100.';
COMMENT ON COLUMN clinical.vitals.respiratory_rate IS 'Respiratory rate.';
COMMENT ON COLUMN clinical.vitals.active           IS 'Soft-delete flag; false = deactivated.';

COMMENT ON TABLE  clinical.diagnoses             IS 'Diagnosis records attached to an encounter.';
COMMENT ON COLUMN clinical.diagnoses.encounter_id IS 'Owning encounter.';
COMMENT ON COLUMN clinical.diagnoses.code        IS 'Optional diagnosis code.';
COMMENT ON COLUMN clinical.diagnoses.description IS 'Diagnosis description (required).';
COMMENT ON COLUMN clinical.diagnoses.active      IS 'Soft-delete flag; false = deactivated.';

COMMENT ON TABLE  clinical.prescriptions              IS 'Doctor medication orders raised within an encounter.';
COMMENT ON COLUMN clinical.prescriptions.encounter_id IS 'Owning encounter.';
COMMENT ON COLUMN clinical.prescriptions.patient_id   IS 'Patient the prescription is for.';
COMMENT ON COLUMN clinical.prescriptions.notes        IS 'Optional prescription notes.';
COMMENT ON COLUMN clinical.prescriptions.active       IS 'Soft-delete flag; false = deactivated.';

COMMENT ON TABLE  clinical.prescription_items                 IS 'Individual medicine lines within a prescription.';
COMMENT ON COLUMN clinical.prescription_items.prescription_id IS 'Owning prescription.';
COMMENT ON COLUMN clinical.prescription_items.medicine_ref    IS 'Optional reference to a pharmacy medicine (no FK yet; pharmacy created later).';
COMMENT ON COLUMN clinical.prescription_items.medicine_name   IS 'Medicine name (required).';
COMMENT ON COLUMN clinical.prescription_items.dose            IS 'Dose instruction.';
COMMENT ON COLUMN clinical.prescription_items.frequency       IS 'Frequency instruction.';
COMMENT ON COLUMN clinical.prescription_items.duration        IS 'Duration instruction.';
COMMENT ON COLUMN clinical.prescription_items.active          IS 'Soft-delete flag; false = deactivated.';

COMMENT ON TABLE  clinical.clinical_orders              IS 'Common diagnostic order entry; consumed later by Laboratory and Radiology.';
COMMENT ON COLUMN clinical.clinical_orders.encounter_id IS 'Owning encounter.';
COMMENT ON COLUMN clinical.clinical_orders.type         IS 'Order type: LAB or RADIOLOGY.';
COMMENT ON COLUMN clinical.clinical_orders.status       IS 'Order status: CREATED, SENT, COMPLETED, CANCELLED.';
COMMENT ON COLUMN clinical.clinical_orders.active       IS 'Soft-delete flag; false = deactivated.';
