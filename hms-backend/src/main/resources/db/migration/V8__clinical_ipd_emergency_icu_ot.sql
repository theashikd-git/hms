-- =====================================================================
-- V8__clinical_ipd_emergency_icu_ot.sql
-- Completes the clinical schema: IPD (wards/rooms/beds/admissions),
-- Emergency (triage), ICU (stays/vitals), Operation Theatre (surgeries).
-- Depends on: clinical.encounters (V5), patient.patients (V3),
--             scheduling.doctors (V4), workforce.employees (V3),
--             identity.users (V2), shared.set_updated_at (V6).
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ---------- IPD ------------------------------------------------------
CREATE TABLE clinical.wards (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    name text NOT NULL,
    type text NOT NULL DEFAULT 'general',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_wards PRIMARY KEY (id),
    CONSTRAINT ux_wards_name UNIQUE (name),
    CONSTRAINT ck_wards_type CHECK (type IN ('general','private','icu','emergency'))
);

CREATE TABLE clinical.rooms (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    ward_id uuid NOT NULL,
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_rooms PRIMARY KEY (id),
    CONSTRAINT fk_rooms_ward FOREIGN KEY (ward_id) REFERENCES clinical.wards (id) ON DELETE RESTRICT,
    CONSTRAINT ux_rooms_ward_name UNIQUE (ward_id, name)
);

CREATE TABLE clinical.beds (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    room_id uuid NOT NULL,
    code text NOT NULL,
    status text NOT NULL DEFAULT 'available',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_beds PRIMARY KEY (id),
    CONSTRAINT fk_beds_room FOREIGN KEY (room_id) REFERENCES clinical.rooms (id) ON DELETE RESTRICT,
    CONSTRAINT ux_beds_room_code UNIQUE (room_id, code),
    CONSTRAINT ck_beds_status CHECK (status IN ('available','occupied','maintenance'))
);

CREATE TABLE clinical.admissions (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL,
    encounter_id uuid NOT NULL,
    attending_doctor_id uuid,
    admitted_at timestamptz NOT NULL DEFAULT now(),
    discharged_at timestamptz,
    status text NOT NULL DEFAULT 'admitted',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_admissions PRIMARY KEY (id),
    CONSTRAINT fk_admissions_patient   FOREIGN KEY (patient_id)   REFERENCES patient.patients (id)     ON DELETE RESTRICT,
    CONSTRAINT fk_admissions_encounter FOREIGN KEY (encounter_id) REFERENCES clinical.encounters (id)  ON DELETE RESTRICT,
    CONSTRAINT fk_admissions_doctor    FOREIGN KEY (attending_doctor_id) REFERENCES scheduling.doctors (id) ON DELETE RESTRICT,
    CONSTRAINT ck_admissions_status    CHECK (status IN ('admitted','discharged')),
    CONSTRAINT ck_admissions_discharge CHECK (discharged_at IS NULL OR discharged_at >= admitted_at)
);

CREATE TABLE clinical.bed_assignments (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    bed_id uuid NOT NULL,
    admission_id uuid NOT NULL,
    patient_id uuid NOT NULL,
    from_ts timestamptz NOT NULL DEFAULT now(),
    to_ts timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_bed_assignments PRIMARY KEY (id),
    CONSTRAINT fk_bed_assignments_bed       FOREIGN KEY (bed_id)       REFERENCES clinical.beds (id)       ON DELETE RESTRICT,
    CONSTRAINT fk_bed_assignments_admission FOREIGN KEY (admission_id) REFERENCES clinical.admissions (id) ON DELETE RESTRICT,
    CONSTRAINT fk_bed_assignments_patient   FOREIGN KEY (patient_id)   REFERENCES patient.patients (id)    ON DELETE RESTRICT,
    CONSTRAINT ck_bed_assignments_period    CHECK (to_ts IS NULL OR to_ts >= from_ts)
);
-- Core invariant: one active patient per bed, one active bed per patient.
CREATE UNIQUE INDEX ux_bed_assignments_active_bed     ON clinical.bed_assignments (bed_id)     WHERE to_ts IS NULL;
CREATE UNIQUE INDEX ux_bed_assignments_active_patient ON clinical.bed_assignments (patient_id) WHERE to_ts IS NULL;

CREATE TABLE clinical.bed_transfers (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    admission_id uuid NOT NULL,
    from_bed_id uuid NOT NULL,
    to_bed_id uuid NOT NULL,
    transferred_at timestamptz NOT NULL DEFAULT now(),
    reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_bed_transfers PRIMARY KEY (id),
    CONSTRAINT fk_bed_transfers_admission FOREIGN KEY (admission_id) REFERENCES clinical.admissions (id) ON DELETE RESTRICT,
    CONSTRAINT fk_bed_transfers_from FOREIGN KEY (from_bed_id) REFERENCES clinical.beds (id) ON DELETE RESTRICT,
    CONSTRAINT fk_bed_transfers_to   FOREIGN KEY (to_bed_id)   REFERENCES clinical.beds (id) ON DELETE RESTRICT,
    CONSTRAINT ck_bed_transfers_diff CHECK (from_bed_id <> to_bed_id)
);

CREATE TABLE clinical.nursing_notes (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    admission_id uuid NOT NULL, note text NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_nursing_notes PRIMARY KEY (id),
    CONSTRAINT fk_nursing_notes_admission FOREIGN KEY (admission_id) REFERENCES clinical.admissions (id) ON DELETE RESTRICT
);

CREATE TABLE clinical.doctor_rounds (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    admission_id uuid NOT NULL, note text NOT NULL, round_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_doctor_rounds PRIMARY KEY (id),
    CONSTRAINT fk_doctor_rounds_admission FOREIGN KEY (admission_id) REFERENCES clinical.admissions (id) ON DELETE RESTRICT
);

CREATE TABLE clinical.medication_administration (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    admission_id uuid NOT NULL, drug text NOT NULL, dose text, administered_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_medication_administration PRIMARY KEY (id),
    CONSTRAINT fk_medication_administration_admission FOREIGN KEY (admission_id) REFERENCES clinical.admissions (id) ON DELETE RESTRICT
);

CREATE TABLE clinical.discharge_summaries (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    admission_id uuid NOT NULL, summary text NOT NULL, discharged_by uuid,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_discharge_summaries PRIMARY KEY (id),
    CONSTRAINT fk_discharge_summaries_admission FOREIGN KEY (admission_id) REFERENCES clinical.admissions (id) ON DELETE RESTRICT,
    CONSTRAINT ux_discharge_summaries_admission UNIQUE (admission_id)
);

-- ---------- Emergency ------------------------------------------------
CREATE TABLE clinical.emergency_cases (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL, encounter_id uuid NOT NULL,
    triage_priority integer NOT NULL, arrived_at timestamptz NOT NULL DEFAULT now(),
    disposition text,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_emergency_cases PRIMARY KEY (id),
    CONSTRAINT fk_emergency_cases_patient   FOREIGN KEY (patient_id)   REFERENCES patient.patients (id)    ON DELETE RESTRICT,
    CONSTRAINT fk_emergency_cases_encounter FOREIGN KEY (encounter_id) REFERENCES clinical.encounters (id) ON DELETE RESTRICT,
    CONSTRAINT ck_emergency_cases_priority CHECK (triage_priority BETWEEN 1 AND 5),
    CONSTRAINT ck_emergency_cases_disposition CHECK (disposition IS NULL OR disposition IN ('admitted','discharged','referred'))
);

CREATE TABLE clinical.triage_assessments (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    emergency_case_id uuid NOT NULL, priority integer NOT NULL, notes text, assessed_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_triage_assessments PRIMARY KEY (id),
    CONSTRAINT fk_triage_assessments_case FOREIGN KEY (emergency_case_id) REFERENCES clinical.emergency_cases (id) ON DELETE RESTRICT,
    CONSTRAINT ck_triage_assessments_priority CHECK (priority BETWEEN 1 AND 5)
);

-- ---------- ICU ------------------------------------------------------
CREATE TABLE clinical.icu_stays (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    admission_id uuid NOT NULL, icu_bed_id uuid NOT NULL,
    from_ts timestamptz NOT NULL DEFAULT now(), to_ts timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_icu_stays PRIMARY KEY (id),
    CONSTRAINT fk_icu_stays_admission FOREIGN KEY (admission_id) REFERENCES clinical.admissions (id) ON DELETE RESTRICT,
    CONSTRAINT fk_icu_stays_bed FOREIGN KEY (icu_bed_id) REFERENCES clinical.beds (id) ON DELETE RESTRICT,
    CONSTRAINT ck_icu_stays_period CHECK (to_ts IS NULL OR to_ts >= from_ts)
);

CREATE TABLE clinical.icu_vitals (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    icu_stay_id uuid NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now(),
    heart_rate integer, blood_pressure text, spo2 integer,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_icu_vitals PRIMARY KEY (id),
    CONSTRAINT fk_icu_vitals_stay FOREIGN KEY (icu_stay_id) REFERENCES clinical.icu_stays (id) ON DELETE RESTRICT,
    CONSTRAINT ck_icu_vitals_hr CHECK (heart_rate IS NULL OR heart_rate >= 0),
    CONSTRAINT ck_icu_vitals_spo2 CHECK (spo2 IS NULL OR spo2 BETWEEN 0 AND 100)
);

CREATE TABLE clinical.icu_notes (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    icu_stay_id uuid NOT NULL, note text NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_icu_notes PRIMARY KEY (id),
    CONSTRAINT fk_icu_notes_stay FOREIGN KEY (icu_stay_id) REFERENCES clinical.icu_stays (id) ON DELETE RESTRICT
);

-- ---------- Operation Theatre ---------------------------------------
CREATE TABLE clinical.ot_slots (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    theatre text NOT NULL, slot_start timestamptz NOT NULL, slot_end timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_ot_slots PRIMARY KEY (id),
    CONSTRAINT ck_ot_slots_period CHECK (slot_end > slot_start),
    CONSTRAINT ex_ot_slots_overlap EXCLUDE USING gist (
        theatre WITH =, tstzrange(slot_start, slot_end) WITH &&
    ) WHERE (active)
);

CREATE TABLE clinical.surgeries (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL, encounter_id uuid NOT NULL, ot_slot_id uuid,
    scheduled_at timestamptz NOT NULL, status text NOT NULL DEFAULT 'scheduled',
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_surgeries PRIMARY KEY (id),
    CONSTRAINT fk_surgeries_patient   FOREIGN KEY (patient_id)   REFERENCES patient.patients (id)    ON DELETE RESTRICT,
    CONSTRAINT fk_surgeries_encounter FOREIGN KEY (encounter_id) REFERENCES clinical.encounters (id) ON DELETE RESTRICT,
    CONSTRAINT fk_surgeries_slot      FOREIGN KEY (ot_slot_id)   REFERENCES clinical.ot_slots (id)   ON DELETE RESTRICT,
    CONSTRAINT ck_surgeries_status CHECK (status IN ('scheduled','in_progress','completed','cancelled'))
);

CREATE TABLE clinical.surgery_team (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    surgery_id uuid NOT NULL, staff_id uuid NOT NULL, role text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_surgery_team PRIMARY KEY (id),
    CONSTRAINT fk_surgery_team_surgery FOREIGN KEY (surgery_id) REFERENCES clinical.surgeries (id) ON DELETE RESTRICT,
    CONSTRAINT fk_surgery_team_staff   FOREIGN KEY (staff_id)   REFERENCES workforce.employees (id) ON DELETE RESTRICT,
    CONSTRAINT ux_surgery_team UNIQUE (surgery_id, staff_id, role),
    CONSTRAINT ck_surgery_team_role CHECK (role IN ('surgeon','assistant','anesthetist'))
);

CREATE TABLE clinical.anesthesia (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    surgery_id uuid NOT NULL, type text, notes text,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_anesthesia PRIMARY KEY (id),
    CONSTRAINT fk_anesthesia_surgery FOREIGN KEY (surgery_id) REFERENCES clinical.surgeries (id) ON DELETE RESTRICT,
    CONSTRAINT ux_anesthesia_surgery UNIQUE (surgery_id)
);

CREATE TABLE clinical.operation_notes (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    surgery_id uuid NOT NULL, notes text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid, updated_by uuid, active boolean NOT NULL DEFAULT true,
    CONSTRAINT pk_operation_notes PRIMARY KEY (id),
    CONSTRAINT fk_operation_notes_surgery FOREIGN KEY (surgery_id) REFERENCES clinical.surgeries (id) ON DELETE RESTRICT,
    CONSTRAINT ux_operation_notes_surgery UNIQUE (surgery_id)
);

-- ---------- business FK indexes + invariants ------------------------
CREATE INDEX ix_rooms_ward_id                     ON clinical.rooms (ward_id);
CREATE INDEX ix_beds_room_id                      ON clinical.beds (room_id);
CREATE INDEX ix_beds_status                       ON clinical.beds (status);
CREATE INDEX ix_admissions_patient_id             ON clinical.admissions (patient_id);
CREATE INDEX ix_admissions_encounter_id           ON clinical.admissions (encounter_id);
CREATE INDEX ix_admissions_doctor_id              ON clinical.admissions (attending_doctor_id);
CREATE INDEX ix_admissions_status                 ON clinical.admissions (status);
CREATE INDEX ix_bed_assignments_bed_id            ON clinical.bed_assignments (bed_id);
CREATE INDEX ix_bed_assignments_admission_id      ON clinical.bed_assignments (admission_id);
CREATE INDEX ix_bed_assignments_patient_id        ON clinical.bed_assignments (patient_id);
CREATE INDEX ix_bed_transfers_admission_id        ON clinical.bed_transfers (admission_id);
CREATE INDEX ix_bed_transfers_from_bed_id         ON clinical.bed_transfers (from_bed_id);
CREATE INDEX ix_bed_transfers_to_bed_id           ON clinical.bed_transfers (to_bed_id);
CREATE INDEX ix_nursing_notes_admission_id        ON clinical.nursing_notes (admission_id);
CREATE INDEX ix_doctor_rounds_admission_id        ON clinical.doctor_rounds (admission_id);
CREATE INDEX ix_medication_administration_admission_id ON clinical.medication_administration (admission_id);
CREATE INDEX ix_emergency_cases_patient_id        ON clinical.emergency_cases (patient_id);
CREATE INDEX ix_emergency_cases_encounter_id      ON clinical.emergency_cases (encounter_id);
CREATE INDEX ix_emergency_cases_priority          ON clinical.emergency_cases (triage_priority);
CREATE INDEX ix_triage_assessments_case_id        ON clinical.triage_assessments (emergency_case_id);
CREATE INDEX ix_icu_stays_admission_id            ON clinical.icu_stays (admission_id);
CREATE INDEX ix_icu_stays_bed_id                  ON clinical.icu_stays (icu_bed_id);
CREATE INDEX ix_icu_vitals_stay_recorded          ON clinical.icu_vitals (icu_stay_id, recorded_at DESC);
CREATE INDEX ix_icu_notes_stay_id                 ON clinical.icu_notes (icu_stay_id);
CREATE INDEX ix_surgeries_patient_id              ON clinical.surgeries (patient_id);
CREATE INDEX ix_surgeries_encounter_id            ON clinical.surgeries (encounter_id);
CREATE INDEX ix_surgeries_slot_id                 ON clinical.surgeries (ot_slot_id);
CREATE INDEX ix_surgeries_status                  ON clinical.surgeries (status);
CREATE INDEX ix_surgery_team_surgery_id           ON clinical.surgery_team (surgery_id);
CREATE INDEX ix_surgery_team_staff_id             ON clinical.surgery_team (staff_id);

-- ---------- audit FK + indexes + updated_at triggers + ownership -----
-- (DRY loop over every table created in this migration, matching the
--  clinical-schema convention established in V5/V6.)
DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'wards','rooms','beds','admissions','bed_assignments','bed_transfers',
        'nursing_notes','doctor_rounds','medication_administration','discharge_summaries',
        'emergency_cases','triage_assessments','icu_stays','icu_vitals','icu_notes',
        'ot_slots','surgeries','surgery_team','anesthesia','operation_notes'
    ] LOOP
        EXECUTE format('ALTER TABLE clinical.%1$I ADD CONSTRAINT fk_%1$s_created_by FOREIGN KEY (created_by) REFERENCES identity.users(id) ON DELETE RESTRICT', t);
        EXECUTE format('ALTER TABLE clinical.%1$I ADD CONSTRAINT fk_%1$s_updated_by FOREIGN KEY (updated_by) REFERENCES identity.users(id) ON DELETE RESTRICT', t);
        EXECUTE format('CREATE INDEX ix_%1$s_created_by ON clinical.%1$I (created_by)', t);
        EXECUTE format('CREATE INDEX ix_%1$s_updated_by ON clinical.%1$I (updated_by)', t);
        EXECUTE format('CREATE TRIGGER tr_%1$s_set_updated_at BEFORE UPDATE ON clinical.%1$I FOR EACH ROW EXECUTE FUNCTION shared.set_updated_at()', t);
        EXECUTE format('ALTER TABLE clinical.%1$I OWNER TO clinical_owner', t);
    END LOOP;
END
$$;

-- ---------- grants ---------------------------------------------------
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA clinical TO hms_app;

-- ---------- documentation -------------------------------------------
COMMENT ON TABLE clinical.beds IS 'Physical beds; status tracks occupancy at a glance.';
COMMENT ON TABLE clinical.admissions IS 'IPD admission episode linked to an encounter.';
COMMENT ON TABLE clinical.bed_assignments IS 'Bed occupancy over time; open rows (to_ts IS NULL) enforce one active patient per bed and one active bed per patient.';
COMMENT ON INDEX clinical.ux_bed_assignments_active_bed IS 'Guarantees a bed holds at most one active patient.';
COMMENT ON TABLE clinical.emergency_cases IS 'Emergency registration with triage priority (1=highest .. 5=lowest).';
COMMENT ON TABLE clinical.ot_slots IS 'Operation theatre time slots; exclusion constraint prevents overlap per theatre.';
