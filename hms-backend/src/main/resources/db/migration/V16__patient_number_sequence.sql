-- File: hms-backend/src/main/resources/db/migration/V16__patient_number_sequence.sql
-- =====================================================================
-- V16__patient_number_sequence.sql
--   Replaces PatientNumberGenerator's old "count() + 1 + random(0,2)"
--   scheme with a real Postgres sequence - same pattern as
--   doctors.doctor_number (V14) / appointments.app_id (V15). The old scheme
--   frequently guessed an already-used patient_number (especially with a
--   small table, which is exactly when the +0..2 random jitter is most
--   likely to land on a number already taken), exhausting
--   PatientService's 5-attempt retry loop and leaking a raw
--   "duplicate key value violates unique constraint ux_patients_number"
--   error to the UI.
--   The sequence is seeded past the highest existing numeric
--   patient_number so newly generated numbers can't collide with
--   historical rows created by the old generator.
-- =====================================================================

CREATE SEQUENCE IF NOT EXISTS patient.patient_number_seq;

SELECT setval(
    'patient.patient_number_seq',
    GREATEST(
        COALESCE((SELECT MAX(patient_number::bigint) FROM patient.patients WHERE patient_number ~ '^[0-9]+$'), 0),
        1
    ),
    true
);
