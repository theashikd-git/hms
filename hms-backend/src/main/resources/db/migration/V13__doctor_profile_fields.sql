-- File: hms-backend/src/main/resources/db/migration/V13__doctor_profile_fields.sql
-- =====================================================================
-- V13__doctor_profile_fields.sql
-- Backs the "Create New Doctor" form (Admin > Doctors):
--   - qualifications -> degree, consultation_fee -> outdoor_fee (renamed to
--     match the new form's field names; same columns, same data).
--   - institution_name, bmdc_reg_no, contact_no, unit, visiting_time,
--     available_days, indoor_fee, note, photo_base64: new profile fields.
--   - reserve_serials: comma-separated list of slot positions (e.g. "6,10,16")
--     that admin blocks from booking - reserved for VIPs/walk-ins/referrals.
--     Read by AppointmentService.generateDaySlots' callers to exclude those
--     positions from what staff can book; visiting_time/available_days are
--     display-only summary text - the real bookable schedule is still
--     doctor_availability (Doctor Setup).
-- =====================================================================

ALTER TABLE scheduling.doctors RENAME COLUMN qualifications TO degree;
ALTER TABLE scheduling.doctors RENAME COLUMN consultation_fee TO outdoor_fee;

ALTER TABLE scheduling.doctors
    ADD COLUMN IF NOT EXISTS institution_name text,
    ADD COLUMN IF NOT EXISTS bmdc_reg_no      text,
    ADD COLUMN IF NOT EXISTS contact_no       text,
    ADD COLUMN IF NOT EXISTS reserve_serials  text,
    ADD COLUMN IF NOT EXISTS unit             text,
    ADD COLUMN IF NOT EXISTS visiting_time    text,
    ADD COLUMN IF NOT EXISTS available_days   text,
    ADD COLUMN IF NOT EXISTS indoor_fee       numeric(12,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS note             text,
    ADD COLUMN IF NOT EXISTS photo_base64     text;

ALTER TABLE scheduling.doctors
    ADD CONSTRAINT ck_doctors_indoor_fee CHECK (indoor_fee >= 0);

COMMENT ON COLUMN scheduling.doctors.degree           IS 'Degree(s) held (renamed from qualifications).';
COMMENT ON COLUMN scheduling.doctors.institution_name IS 'Institution where the degree was obtained.';
COMMENT ON COLUMN scheduling.doctors.bmdc_reg_no      IS 'Medical council registration number.';
COMMENT ON COLUMN scheduling.doctors.contact_no       IS 'Doctor''s direct contact number.';
COMMENT ON COLUMN scheduling.doctors.reserve_serials  IS 'Comma-separated slot positions (e.g. "6,10,16") blocked from staff/online booking for this doctor - reserved for VIPs, walk-ins, or referrals.';
COMMENT ON COLUMN scheduling.doctors.unit             IS 'Sub-division within the department.';
COMMENT ON COLUMN scheduling.doctors.visiting_time    IS 'Display-only free-text summary (e.g. "6:00 PM - 9:00 PM"); actual bookable schedule is doctor_availability.';
COMMENT ON COLUMN scheduling.doctors.available_days   IS 'Display-only free-text summary (e.g. "Sat, Mon, Wed"); actual bookable schedule is doctor_availability.';
COMMENT ON COLUMN scheduling.doctors.outdoor_fee      IS 'OPD consultation fee (renamed from consultation_fee).';
COMMENT ON COLUMN scheduling.doctors.indoor_fee       IS 'Fee for admitted (IPD) patients.';
COMMENT ON COLUMN scheduling.doctors.note             IS 'Free-text admin note.';
COMMENT ON COLUMN scheduling.doctors.photo_base64     IS 'Doctor photo, captured the same way as Patient Registration (data URL).';
