-- =====================================================================
-- V1__foundation.sql  (reference foundation)
-- Extensions, bounded-context schemas, and roles.
-- Replace with your existing V1 if you already have one.
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE r text;
BEGIN
    FOREACH r IN ARRAY ARRAY[
        'hms_app','identity_owner','audit_owner','patient_owner',
        'workforce_owner','scheduling_owner','clinical_owner','shared_owner'
    ] LOOP
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('CREATE ROLE %I NOLOGIN', r);
        END IF;
    END LOOP;
END
$$;

CREATE SCHEMA IF NOT EXISTS identity   AUTHORIZATION identity_owner;
CREATE SCHEMA IF NOT EXISTS audit      AUTHORIZATION audit_owner;
CREATE SCHEMA IF NOT EXISTS patient    AUTHORIZATION patient_owner;
CREATE SCHEMA IF NOT EXISTS workforce  AUTHORIZATION workforce_owner;
CREATE SCHEMA IF NOT EXISTS shared     AUTHORIZATION shared_owner;

GRANT USAGE ON SCHEMA identity, patient, workforce, shared TO hms_app;
