-- =====================================================================
-- V27__doctor_availability_overnight.sql
-- Per explicit user request: remove the "end time must be after start
-- time" restriction on Doctor Setup schedules - a doctor's shift should be
-- freely settable (e.g. a night shift like 10 PM to 6 AM, which spans past
-- midnight and previously had no way to be represented at all, since
-- end_time <= start_time was always rejected).
--
-- ck_doctor_availability_time (end_time > start_time) is dropped entirely.
-- ex_doctor_availability_overlap is redefined so overlap detection still
-- works correctly for a wrapped/overnight window: whenever end_time <=
-- start_time, the window is treated as running past midnight into the next
-- day (end + 1 day) rather than being an invalid/empty range. A same-day
-- window (end_time > start_time) is unaffected.
-- =====================================================================

ALTER TABLE scheduling.doctor_availability DROP CONSTRAINT ck_doctor_availability_time;
ALTER TABLE scheduling.doctor_availability DROP CONSTRAINT ex_doctor_availability_overlap;

ALTER TABLE scheduling.doctor_availability
    ADD CONSTRAINT ex_doctor_availability_overlap EXCLUDE USING gist (
        doctor_id   WITH =,
        day_of_week WITH =,
        tsrange(
            ('2000-01-01'::date + start_time),
            ('2000-01-01'::date + end_time)
                + (CASE WHEN end_time <= start_time THEN interval '1 day' ELSE interval '0' END)
        ) WITH &&
    ) WHERE (active);
