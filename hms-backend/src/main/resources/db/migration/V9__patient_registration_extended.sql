-- File: hms-backend/src/main/resources/db/migration/V9__patient_registration_extended.sql
-- =====================================================================
-- V9__patient_registration_extended.sql
-- Extends patient.patients with the full registration form fields
-- (demographics, card, photo, address, contact person) and adds the
-- updated_at trigger + ownership hardening the patient schema was
-- missing from V3. Additive only - no existing columns changed/removed.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;

ALTER TABLE patient.patients
    ADD COLUMN IF NOT EXISTS religion              text,
    ADD COLUMN IF NOT EXISTS marital_status         text,
    ADD COLUMN IF NOT EXISTS occupation             text,
    ADD COLUMN IF NOT EXISTS father_spouse_name     text,
    ADD COLUMN IF NOT EXISTS mother_name            text,
    ADD COLUMN IF NOT EXISTS card_type              text NOT NULL DEFAULT 'regular',
    ADD COLUMN IF NOT EXISTS card_issue_date        date NOT NULL DEFAULT CURRENT_DATE,
    ADD COLUMN IF NOT EXISTS card_status            text NOT NULL DEFAULT 'not_issued',
    ADD COLUMN IF NOT EXISTS photo_base64           text,
    ADD COLUMN IF NOT EXISTS age_years              integer,
    ADD COLUMN IF NOT EXISTS age_months             integer,
    ADD COLUMN IF NOT EXISTS age_days               integer,
    ADD COLUMN IF NOT EXISTS house_no               text,
    ADD COLUMN IF NOT EXISTS road_no                text,
    ADD COLUMN IF NOT EXISTS area                   text,
    ADD COLUMN IF NOT EXISTS post_office            text,
    ADD COLUMN IF NOT EXISTS police_station         text,
    ADD COLUMN IF NOT EXISTS upazila                text,
    ADD COLUMN IF NOT EXISTS district               text,
    ADD COLUMN IF NOT EXISTS country                text NOT NULL DEFAULT 'Bangladesh',
    ADD COLUMN IF NOT EXISTS contact_person_relation text,
    ADD COLUMN IF NOT EXISTS contact_person_address  text,
    ADD COLUMN IF NOT EXISTS appointment_id          uuid;

-- emergency_contact_name / emergency_contact_phone (added in V3) are reused
-- as the "Contact Person" name/contact-no fields from the registration form -
-- no duplicate columns added for those two.

ALTER TABLE patient.patients
    ADD CONSTRAINT ck_patients_card_type   CHECK (card_type IN ('regular','vip')),
    ADD CONSTRAINT ck_patients_card_status CHECK (card_status IN ('issued','not_issued')),
    ADD CONSTRAINT ck_patients_age_years   CHECK (age_years  IS NULL OR age_years  >= 0),
    ADD CONSTRAINT ck_patients_age_months  CHECK (age_months IS NULL OR age_months BETWEEN 0 AND 11),
    ADD CONSTRAINT ck_patients_age_days    CHECK (age_days   IS NULL OR age_days   BETWEEN 0 AND 30),
    ADD CONSTRAINT fk_patients_appointment FOREIGN KEY (appointment_id)
        REFERENCES scheduling.appointments (id) ON DELETE RESTRICT;

-- Search-screen filters: registration date range, name, sex, religion, mobile, DOB.
CREATE INDEX IF NOT EXISTS ix_patients_created_at       ON patient.patients (created_at);
CREATE INDEX IF NOT EXISTS ix_patients_gender           ON patient.patients (gender);
CREATE INDEX IF NOT EXISTS ix_patients_religion         ON patient.patients (religion);
CREATE INDEX IF NOT EXISTS ix_patients_date_of_birth    ON patient.patients (date_of_birth);
CREATE INDEX IF NOT EXISTS ix_patients_appointment_id   ON patient.patients (appointment_id);
CREATE INDEX IF NOT EXISTS ix_patients_full_name_trgm   ON patient.patients USING gin (full_name gin_trgm_ops);

-- patient.patients predates the updated_at-trigger convention (introduced in
-- V6 for clinical) - bring it in line now.
DROP TRIGGER IF EXISTS tr_patients_set_updated_at ON patient.patients;
CREATE TRIGGER tr_patients_set_updated_at
    BEFORE UPDATE ON patient.patients
    FOR EACH ROW EXECUTE FUNCTION shared.set_updated_at();

ALTER TABLE patient.patients OWNER TO patient_owner;

ALTER DEFAULT PRIVILEGES FOR ROLE patient_owner IN SCHEMA patient
    GRANT SELECT, INSERT, UPDATE ON TABLES TO hms_app;

COMMENT ON COLUMN patient.patients.father_spouse_name  IS 'Father''s name, or spouse''s name if married - required at the application layer.';
COMMENT ON COLUMN patient.patients.card_type            IS 'Patient ID card type: regular or vip.';
COMMENT ON COLUMN patient.patients.card_status          IS 'Patient ID card issuance status: issued or not_issued.';
COMMENT ON COLUMN patient.patients.photo_base64         IS 'Patient photo captured at registration, stored as a base64 data URL (no separate file-storage subsystem).';
COMMENT ON COLUMN patient.patients.age_years            IS 'Manually entered age in years, used when date_of_birth is unknown.';
COMMENT ON COLUMN patient.patients.post_office          IS 'P.O. (Post Office) - required at the application layer.';
COMMENT ON COLUMN patient.patients.appointment_id       IS 'Optional link to the appointment this registration was created from (Appointment module, not yet built).';
COMMENT ON COLUMN patient.patients.emergency_contact_name  IS 'Reused as the Contact Person name from the registration form.';
COMMENT ON COLUMN patient.patients.emergency_contact_phone IS 'Reused as the Contact Person contact number from the registration form.';