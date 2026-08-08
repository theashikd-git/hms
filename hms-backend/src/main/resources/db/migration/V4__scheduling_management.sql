-- =====================================================================
-- V4__scheduling_management.sql
-- Hospital Management System (HMS)
-- Bounded context : scheduling  (Doctor Management, Appointment Management)
-- Engine          : PostgreSQL 16
-- Runs after      : V1 (extensions/roles), V2 (identity), V3 (patient, workforce)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Extensions
-- ---------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ---------------------------------------------------------------------
-- 2. Roles (idempotent guards; created in V1, ensured here)
-- ---------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'scheduling_owner') THEN
        CREATE ROLE scheduling_owner NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hms_app') THEN
        CREATE ROLE hms_app NOLOGIN;
    END IF;
END
$$;

-- ---------------------------------------------------------------------
-- 3. Schema
-- ---------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS scheduling AUTHORIZATION scheduling_owner;

-- ---------------------------------------------------------------------
-- 4. Tables
-- ---------------------------------------------------------------------

-- 4.1 specialties -----------------------------------------------------
CREATE TABLE scheduling.specialties (
    id          uuid        NOT NULL DEFAULT gen_random_uuid(),
    name        text        NOT NULL,
    description text,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    created_by  uuid,
    updated_by  uuid,
    active      boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_specialties        PRIMARY KEY (id),
    CONSTRAINT ux_specialties_name   UNIQUE (name)
);

-- 4.2 doctors ---------------------------------------------------------
CREATE TABLE scheduling.doctors (
    id               uuid          NOT NULL DEFAULT gen_random_uuid(),
    employee_id      uuid          NOT NULL,
    specialty_id     uuid,
    qualifications   text,
    consultation_fee numeric(12,2) NOT NULL DEFAULT 0,
    status           text          NOT NULL DEFAULT 'active',
    created_at       timestamptz   NOT NULL DEFAULT now(),
    updated_at       timestamptz   NOT NULL DEFAULT now(),
    created_by       uuid,
    updated_by       uuid,
    active           boolean       NOT NULL DEFAULT true,
    CONSTRAINT pk_doctors                  PRIMARY KEY (id),
    CONSTRAINT ux_doctors_employee_id      UNIQUE (employee_id),
    CONSTRAINT fk_doctors_employee         FOREIGN KEY (employee_id)
        REFERENCES workforce.employees (id),
    CONSTRAINT fk_doctors_specialty        FOREIGN KEY (specialty_id)
        REFERENCES scheduling.specialties (id),
    CONSTRAINT ck_doctors_status           CHECK (status IN ('active','inactive','on_leave')),
    CONSTRAINT ck_doctors_consultation_fee CHECK (consultation_fee >= 0)
);

-- 4.3 doctor_availability --------------------------------------------
CREATE TABLE scheduling.doctor_availability (
    id          uuid        NOT NULL DEFAULT gen_random_uuid(),
    doctor_id   uuid        NOT NULL,
    day_of_week integer     NOT NULL,
    start_time  time        NOT NULL,
    end_time    time        NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    created_by  uuid,
    updated_by  uuid,
    active      boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_doctor_availability            PRIMARY KEY (id),
    CONSTRAINT fk_doctor_availability_doctor     FOREIGN KEY (doctor_id)
        REFERENCES scheduling.doctors (id),
    CONSTRAINT ck_doctor_availability_day_of_week CHECK (day_of_week BETWEEN 0 AND 6),
    CONSTRAINT ck_doctor_availability_time        CHECK (end_time > start_time),
    CONSTRAINT ex_doctor_availability_overlap EXCLUDE USING gist (
        doctor_id   WITH =,
        day_of_week WITH =,
        tsrange(('2000-01-01'::date + start_time), ('2000-01-01'::date + end_time)) WITH &&
    ) WHERE (active)
);

-- 4.4 appointments ----------------------------------------------------
CREATE TABLE scheduling.appointments (
    id                    uuid        NOT NULL DEFAULT gen_random_uuid(),
    patient_id            uuid        NOT NULL,
    doctor_id             uuid        NOT NULL,
    slot_start            timestamptz NOT NULL,
    slot_end              timestamptz NOT NULL,
    status                text        NOT NULL DEFAULT 'booked',
    source                text        NOT NULL,
    token_no              integer,
    parent_appointment_id uuid,
    created_at            timestamptz NOT NULL DEFAULT now(),
    updated_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_by            uuid,
    active                boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_appointments          PRIMARY KEY (id),
    CONSTRAINT fk_appointments_patient  FOREIGN KEY (patient_id)
        REFERENCES patient.patients (id),
    CONSTRAINT fk_appointments_doctor   FOREIGN KEY (doctor_id)
        REFERENCES scheduling.doctors (id),
    CONSTRAINT fk_appointments_parent   FOREIGN KEY (parent_appointment_id)
        REFERENCES scheduling.appointments (id),
    CONSTRAINT ck_appointments_status   CHECK (status IN ('booked','completed','cancelled','no_show')),
    CONSTRAINT ck_appointments_source   CHECK (source IN ('booked','walk_in')),
    CONSTRAINT ck_appointments_slot     CHECK (slot_end > slot_start),
    CONSTRAINT ex_appointments_doctor_overlap EXCLUDE USING gist (
        doctor_id WITH =,
        tstzrange(slot_start, slot_end) WITH &&
    ) WHERE (status = 'booked')
);

-- ---------------------------------------------------------------------
-- 5. Indexes (every foreign key is covered)
--    employee_id -> ux_doctors_employee_id
--    appointments.doctor_id -> ix_appointments_doctor_id_slot_start (leftmost)
-- ---------------------------------------------------------------------
CREATE INDEX ix_doctors_specialty_id              ON scheduling.doctors (specialty_id);
CREATE INDEX ix_doctors_status                    ON scheduling.doctors (status);
CREATE INDEX ix_doctor_availability_doctor_id     ON scheduling.doctor_availability (doctor_id);
CREATE INDEX ix_appointments_patient_id           ON scheduling.appointments (patient_id);
CREATE INDEX ix_appointments_doctor_id_slot_start ON scheduling.appointments (doctor_id, slot_start);
CREATE INDEX ix_appointments_status               ON scheduling.appointments (status);
CREATE INDEX ix_appointments_parent_appointment_id ON scheduling.appointments (parent_appointment_id);

-- ---------------------------------------------------------------------
-- 6. Security / grants
-- ---------------------------------------------------------------------
GRANT USAGE, CREATE            ON SCHEMA scheduling            TO scheduling_owner;
GRANT ALL PRIVILEGES           ON ALL TABLES IN SCHEMA scheduling TO scheduling_owner;

GRANT USAGE                    ON SCHEMA scheduling            TO hms_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA scheduling TO hms_app;

-- required cross-schema SELECT on reference tables only
GRANT USAGE ON SCHEMA workforce TO hms_app;
GRANT SELECT ON workforce.employees TO hms_app;
GRANT USAGE ON SCHEMA patient TO hms_app;
GRANT SELECT ON patient.patients TO hms_app;

-- ---------------------------------------------------------------------
-- 7. Documentation
-- ---------------------------------------------------------------------
COMMENT ON SCHEMA scheduling IS 'Practitioner & Scheduling bounded context: doctor clinical profiles and patient appointments.';

COMMENT ON TABLE  scheduling.specialties             IS 'Doctor specialty lookup.';
COMMENT ON COLUMN scheduling.specialties.name        IS 'Unique specialty name.';
COMMENT ON COLUMN scheduling.specialties.description IS 'Optional description of the specialty.';
COMMENT ON COLUMN scheduling.specialties.active      IS 'Soft-delete flag; false = deactivated.';

COMMENT ON TABLE  scheduling.doctors                  IS 'Clinical doctor profile linked one-to-one to a workforce employee.';
COMMENT ON COLUMN scheduling.doctors.employee_id      IS 'Employee this doctor profile belongs to; unique (one profile per employee).';
COMMENT ON COLUMN scheduling.doctors.specialty_id     IS 'Optional specialty reference.';
COMMENT ON COLUMN scheduling.doctors.qualifications   IS 'Free-text qualifications.';
COMMENT ON COLUMN scheduling.doctors.consultation_fee IS 'Consultation fee; must be >= 0.';
COMMENT ON COLUMN scheduling.doctors.status           IS 'Doctor status: active, inactive, or on_leave.';
COMMENT ON COLUMN scheduling.doctors.active           IS 'Soft-delete flag; false = deactivated.';

COMMENT ON TABLE  scheduling.doctor_availability             IS 'Recurring weekly working periods for a doctor.';
COMMENT ON COLUMN scheduling.doctor_availability.doctor_id   IS 'Doctor the availability period belongs to.';
COMMENT ON COLUMN scheduling.doctor_availability.day_of_week IS 'Day of week, 0 (Sunday) to 6 (Saturday).';
COMMENT ON COLUMN scheduling.doctor_availability.start_time  IS 'Period start time of day.';
COMMENT ON COLUMN scheduling.doctor_availability.end_time    IS 'Period end time of day; must be after start_time.';
COMMENT ON CONSTRAINT ex_doctor_availability_overlap ON scheduling.doctor_availability IS 'Prevents overlapping active availability periods for the same doctor on the same day.';

COMMENT ON TABLE  scheduling.appointments                       IS 'Patient appointment bookings against a doctor time slot.';
COMMENT ON COLUMN scheduling.appointments.patient_id            IS 'Patient the appointment is for.';
COMMENT ON COLUMN scheduling.appointments.doctor_id             IS 'Doctor the appointment is with.';
COMMENT ON COLUMN scheduling.appointments.slot_start            IS 'Appointment slot start (inclusive).';
COMMENT ON COLUMN scheduling.appointments.slot_end              IS 'Appointment slot end (exclusive); must be after slot_start.';
COMMENT ON COLUMN scheduling.appointments.status               IS 'Lifecycle status: booked, completed, cancelled, no_show.';
COMMENT ON COLUMN scheduling.appointments.source               IS 'Origin of the appointment: booked or walk_in.';
COMMENT ON COLUMN scheduling.appointments.token_no             IS 'Optional queue token number.';
COMMENT ON COLUMN scheduling.appointments.parent_appointment_id IS 'Originating appointment when this is a follow-up.';
COMMENT ON CONSTRAINT ex_appointments_doctor_overlap ON scheduling.appointments IS 'Prevents overlapping booked appointments for the same doctor; only status=booked is constrained.';
