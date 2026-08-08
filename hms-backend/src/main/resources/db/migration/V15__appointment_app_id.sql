-- File: hms-backend/src/main/resources/db/migration/V15__appointment_app_id.sql
-- =====================================================================
-- V15__appointment_app_id.sql
--   Replaces the old letter-prefixed "A001, A002..." serial (computed fresh
--   per request from the doctor's initial + day position, never stored
--   consistently) with app_id: a plain globally-unique auto-increment
--   integer, assigned once at booking time and stored on the row - same
--   sequence-backed pattern as doctors.doctor_number (V14) / patients.patient_number.
--   This is what's shown on the slot card as "App.Id", used for the booking
--   modal's "Appointment ID -> Fetch" lookup, and printed on the slip.
--   The old serial_no column is left in place (unused going forward) rather
--   than dropped, so no historical data is lost.
-- =====================================================================

CREATE SEQUENCE IF NOT EXISTS scheduling.appointment_app_id_seq;

ALTER TABLE scheduling.appointments
    ADD COLUMN IF NOT EXISTS app_id bigint;

UPDATE scheduling.appointments
    SET app_id = nextval('scheduling.appointment_app_id_seq')
    WHERE app_id IS NULL;

ALTER TABLE scheduling.appointments
    ALTER COLUMN app_id SET DEFAULT nextval('scheduling.appointment_app_id_seq'),
    ALTER COLUMN app_id SET NOT NULL,
    ADD CONSTRAINT ux_appointments_app_id UNIQUE (app_id);

COMMENT ON COLUMN scheduling.appointments.app_id IS 'Plain globally-unique auto-increment integer id (1, 2, 3...) shown on the card, used for Appointment ID lookup, and printed on the slip. Replaces the old letter-prefixed serial_no scheme.';
COMMENT ON COLUMN scheduling.appointments.serial_no IS 'Deprecated - superseded by app_id. Left in place for historical rows only, no longer written.';
