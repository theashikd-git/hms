-- File: hms-backend/src/main/resources/db/migration/V30__sequential_ids_users_departments_tests.sql
-- Admin > Users / Departments / Tests: add a plain sequential Id (1, 2, 3...)
-- shown in the UI instead of the internal UUID - Doctors already had this
-- (doctors.doctor_number, V14); these three didn't, so those Admin list
-- screens had no stable ascending Id column at all. Same pattern: a real DB
-- sequence per schema (admin-only, low-volume creation - no need for
-- patient_number's count()+retry approach).

CREATE SEQUENCE IF NOT EXISTS identity.user_number_seq;
CREATE SEQUENCE IF NOT EXISTS workforce.department_number_seq;
CREATE SEQUENCE IF NOT EXISTS diagnostics.test_number_seq;

ALTER TABLE identity.users
    ADD COLUMN IF NOT EXISTS user_number bigint;
UPDATE identity.users
    SET user_number = nextval('identity.user_number_seq')
    WHERE user_number IS NULL;
ALTER TABLE identity.users
    ALTER COLUMN user_number SET DEFAULT nextval('identity.user_number_seq'),
    ALTER COLUMN user_number SET NOT NULL,
    ADD CONSTRAINT ux_users_user_number UNIQUE (user_number);

ALTER TABLE workforce.departments
    ADD COLUMN IF NOT EXISTS department_number bigint;
UPDATE workforce.departments
    SET department_number = nextval('workforce.department_number_seq')
    WHERE department_number IS NULL;
ALTER TABLE workforce.departments
    ALTER COLUMN department_number SET DEFAULT nextval('workforce.department_number_seq'),
    ALTER COLUMN department_number SET NOT NULL,
    ADD CONSTRAINT ux_departments_department_number UNIQUE (department_number);

ALTER TABLE diagnostics.diagnostic_tests
    ADD COLUMN IF NOT EXISTS test_number bigint;
UPDATE diagnostics.diagnostic_tests
    SET test_number = nextval('diagnostics.test_number_seq')
    WHERE test_number IS NULL;
ALTER TABLE diagnostics.diagnostic_tests
    ALTER COLUMN test_number SET DEFAULT nextval('diagnostics.test_number_seq'),
    ALTER COLUMN test_number SET NOT NULL,
    ADD CONSTRAINT ux_diagnostic_tests_test_number UNIQUE (test_number);

COMMENT ON COLUMN identity.users.user_number IS 'Plain sequential Id (1, 2, 3...) shown in Admin > Users instead of the internal UUID.';
COMMENT ON COLUMN workforce.departments.department_number IS 'Plain sequential Id (1, 2, 3...) shown in Admin > Departments instead of the internal UUID.';
COMMENT ON COLUMN diagnostics.diagnostic_tests.test_number IS 'Plain sequential Id (1, 2, 3...) shown in Admin > Tests instead of the internal UUID.';
