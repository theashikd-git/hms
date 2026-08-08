-- File: hms-backend/src/main/resources/db/migration/V10__patient_gender_case_insensitive.sql
-- =====================================================================
-- V10__patient_gender_case_insensitive.sql
-- The V3 CHECK constraint on patient.patients.gender only allowed
-- lowercase 'male'/'female'/'other'. The Registration form (and the
-- Patient entity) send capitalized values ("Male"/"Female"/"Other"),
-- so every save with a Sex selected failed with a constraint violation
-- (surfaced to the UI as a generic save error / 500). Make the check
-- case-insensitive instead of forcing a value transform on either side.
-- =====================================================================

ALTER TABLE patient.patients
    DROP CONSTRAINT IF EXISTS ck_patients_gender;

ALTER TABLE patient.patients
    ADD CONSTRAINT ck_patients_gender
        CHECK (gender IS NULL OR lower(gender) IN ('male', 'female', 'other'));
