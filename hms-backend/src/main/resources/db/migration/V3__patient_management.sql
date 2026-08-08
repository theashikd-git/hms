-- =====================================================================
-- V3__patient_management.sql  (reference foundation)
-- Patient core + workforce (departments, employees) reference tables.
-- =====================================================================

CREATE TABLE patient.patients (
    id                      uuid        NOT NULL DEFAULT gen_random_uuid(),
    patient_number          text        NOT NULL,
    full_name               text        NOT NULL,
    date_of_birth           date,
    gender                  text,
    blood_group             text,
    mobile                  text,
    national_id             text,
    emergency_contact_name  text,
    emergency_contact_phone text,
    is_unknown              boolean     NOT NULL DEFAULT false,
    deceased                boolean     NOT NULL DEFAULT false,
    deceased_date           date,
    merged_into_id          uuid,
    created_at              timestamptz NOT NULL DEFAULT now(),
    updated_at              timestamptz NOT NULL DEFAULT now(),
    created_by              uuid,
    updated_by              uuid,
    active                  boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_patients               PRIMARY KEY (id),
    CONSTRAINT ux_patients_number        UNIQUE (patient_number),
    CONSTRAINT ux_patients_national_id   UNIQUE (national_id),
    CONSTRAINT fk_patients_merged_into   FOREIGN KEY (merged_into_id) REFERENCES patient.patients (id) ON DELETE RESTRICT,
    CONSTRAINT ck_patients_gender        CHECK (gender IS NULL OR gender IN ('male','female','other'))
);
CREATE INDEX ix_patients_mobile         ON patient.patients (mobile);
CREATE INDEX ix_patients_merged_into_id ON patient.patients (merged_into_id);

CREATE TABLE patient.patient_allergies (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL,
    substance text NOT NULL, reaction text, severity text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid,
    active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_patient_allergies      PRIMARY KEY (id),
    CONSTRAINT fk_patient_allergies_pat  FOREIGN KEY (patient_id) REFERENCES patient.patients (id) ON DELETE RESTRICT
);
CREATE INDEX ix_patient_allergies_patient_id ON patient.patient_allergies (patient_id);

CREATE TABLE workforce.departments (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid,
    active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_departments      PRIMARY KEY (id),
    CONSTRAINT ux_departments_name UNIQUE (name)
);

CREATE TABLE workforce.employees (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    code text NOT NULL,
    full_name text,
    department_id uuid,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid,
    active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_employees            PRIMARY KEY (id),
    CONSTRAINT ux_employees_code       UNIQUE (code),
    CONSTRAINT fk_employees_department FOREIGN KEY (department_id) REFERENCES workforce.departments (id) ON DELETE RESTRICT
);
CREATE INDEX ix_employees_department_id ON workforce.employees (department_id);

GRANT USAGE ON SCHEMA patient, workforce TO hms_app;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA patient TO hms_app;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA workforce TO hms_app;
