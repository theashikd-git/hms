-- File: hms-backend/src/main/resources/db/migration/V12__doctor_setup_and_daily_summary.sql
-- =====================================================================
-- V12__doctor_setup_and_daily_summary.sql
-- Backs the redesigned Doctor Setup / Daily Summary / Appointment Report
-- screens:
--   - doctors.designation: shown alongside department/specialty on the
--     Doctors list and the Doctor Setup read-only panel.
--   - doctor_availability.slot_range_minutes: slot length now lives on the
--     schedule block itself (a doctor can have a 10-min morning block and a
--     20-min evening block), not once on the doctor. doctors.slot_duration_minutes
--     (V11) is left in place as a form default but is no longer read when
--     generating slots.
--   - appointments.confirmed: the Yes/No confirmation toggle on the Daily
--     Summary sheet - independent of the booked/completed/cancelled/no_show
--     lifecycle status.
--   - appointments.serial_no: the per-doctor, per-day "A001"-style slot
--     label shown on the Daily Summary sheet (prefix = doctor's first
--     initial, number = that slot's position in the day, reset daily).
-- =====================================================================

ALTER TABLE scheduling.doctors
    ADD COLUMN IF NOT EXISTS designation text;

ALTER TABLE scheduling.doctor_availability
    ADD COLUMN IF NOT EXISTS slot_range_minutes integer NOT NULL DEFAULT 30;

ALTER TABLE scheduling.doctor_availability
    ADD CONSTRAINT ck_doctor_availability_slot_range CHECK (slot_range_minutes > 0);

ALTER TABLE scheduling.appointments
    ADD COLUMN IF NOT EXISTS confirmed boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS serial_no text;

COMMENT ON COLUMN scheduling.doctors.designation                        IS 'Doctor''s job title (e.g. "Senior Consultant"), shown on the Doctors and Doctor Setup screens.';
COMMENT ON COLUMN scheduling.doctor_availability.slot_range_minutes     IS 'Length of one bookable slot within this specific availability window, in minutes.';
COMMENT ON COLUMN scheduling.appointments.confirmed                     IS 'Manual Yes/No confirmation toggle on the Daily Summary sheet, independent of status.';
COMMENT ON COLUMN scheduling.appointments.serial_no                     IS 'Daily per-doctor slot label shown on the Daily Summary sheet, e.g. "A001".';
