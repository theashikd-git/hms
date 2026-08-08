-- File: hms-backend/src/main/resources/db/migration/V17__appointment_status_confirmed.sql
-- =====================================================================
-- V17__appointment_status_confirmed.sql
--   Adds 'confirmed' as a valid appointments.status value. The booking
--   modal's Status dropdown is now simplified to just two choices - Booked
--   and Confirmed - replacing the separate boolean `confirmed` toggle
--   (Daily Summary's old Yes/No "Confirmation" column) as the way to mark
--   an appointment confirmed. pending/completed/cancelled/no_show remain
--   valid status values (used by other code paths, e.g. the card grid's
--   Cancel action still sets 'cancelled') - only the dropdown's visible
--   choices were trimmed on the frontend, not the underlying status enum.
--   A confirmed appointment still holds its slot exactly like booked/
--   pending, so it's added to the overlap-prevention exclusion constraint
--   too.
-- =====================================================================

ALTER TABLE scheduling.appointments
    DROP CONSTRAINT ck_appointments_status;
ALTER TABLE scheduling.appointments
    ADD CONSTRAINT ck_appointments_status CHECK (status IN ('booked','confirmed','pending','completed','cancelled','no_show'));

ALTER TABLE scheduling.appointments
    DROP CONSTRAINT ex_appointments_doctor_overlap;
ALTER TABLE scheduling.appointments
    ADD CONSTRAINT ex_appointments_doctor_overlap EXCLUDE USING gist (
        doctor_id WITH =,
        tstzrange(slot_start, slot_end) WITH &&
    ) WHERE (status IN ('booked','confirmed','pending'));
