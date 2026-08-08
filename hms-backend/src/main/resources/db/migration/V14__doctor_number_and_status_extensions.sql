-- File: hms-backend/src/main/resources/db/migration/V14__doctor_number_and_status_extensions.sql
-- =====================================================================
-- V14__doctor_number_and_status_extensions.sql
--   - doctors.doctor_number: plain sequential id (1, 2, 3...) shown on the
--     Doctors screen instead of the internal UUID - same idea as
--     patients.patient_number (V9), but backed by a real sequence since
--     doctor creation is low-volume/admin-only (no need for the patient
--     number's count()+retry approach).
--   - appointments: 'pending' added as a status value (the new booking
--     modal's Status dropdown), and the overlap-prevention exclusion
--     constraint now also covers 'pending' so a pending appointment blocks
--     the same double-booking a booked one does; only cancelled/completed/
--     no_show free the slot.
--   - patients: email, address (single free-text field - separate from the
--     structured house/road/area/... breakdown, for the quick-booking
--     modal), referred_by.
-- =====================================================================

CREATE SEQUENCE IF NOT EXISTS scheduling.doctor_number_seq;

ALTER TABLE scheduling.doctors
    ADD COLUMN IF NOT EXISTS doctor_number bigint;

UPDATE scheduling.doctors
    SET doctor_number = nextval('scheduling.doctor_number_seq')
    WHERE doctor_number IS NULL;

ALTER TABLE scheduling.doctors
    ALTER COLUMN doctor_number SET DEFAULT nextval('scheduling.doctor_number_seq'),
    ALTER COLUMN doctor_number SET NOT NULL,
    ADD CONSTRAINT ux_doctors_doctor_number UNIQUE (doctor_number);

ALTER TABLE scheduling.appointments
    DROP CONSTRAINT ck_appointments_status;
ALTER TABLE scheduling.appointments
    ADD CONSTRAINT ck_appointments_status CHECK (status IN ('booked','pending','completed','cancelled','no_show'));

ALTER TABLE scheduling.appointments
    DROP CONSTRAINT ex_appointments_doctor_overlap;
ALTER TABLE scheduling.appointments
    ADD CONSTRAINT ex_appointments_doctor_overlap EXCLUDE USING gist (
        doctor_id WITH =,
        tstzrange(slot_start, slot_end) WITH &&
    ) WHERE (status IN ('booked','pending'));

ALTER TABLE patient.patients
    ADD COLUMN IF NOT EXISTS email       text,
    ADD COLUMN IF NOT EXISTS address     text,
    ADD COLUMN IF NOT EXISTS referred_by text;

COMMENT ON COLUMN scheduling.doctors.doctor_number      IS 'Plain sequential doctor id (1, 2, 3...) shown in the UI instead of the internal UUID.';
COMMENT ON COLUMN patient.patients.email                IS 'Patient email address (optional).';
COMMENT ON COLUMN patient.patients.address              IS 'Single free-text address, distinct from the structured house/road/area/... breakdown; used by the quick appointment-booking flow.';
COMMENT ON COLUMN patient.patients.referred_by          IS 'Who referred the patient (free text).';
