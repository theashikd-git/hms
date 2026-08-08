-- File: hms-backend/src/main/resources/db/migration/V21__user_name_designation.sql
-- =====================================================================
-- V21__user_name_designation.sql
--   Per explicit user request: creating a user now needs a Name and
--   Designation, and that Name (not the login username) is what should be
--   shown everywhere a staff member's identity appears in the UI - OPD and
--   Diagnostics bill printouts, Billing & Account's cash-handover screens,
--   and the app header - with the Admin > Users list searchable by name.
--
--   Both columns are added nullable (not a DB-level NOT NULL/CHECK) because
--   identity.users already has rows from V7's seed data (SUPER_ADMIN,
--   ADMIN, etc.) that predate this concept - a hard NOT NULL would break
--   those existing accounts. full_name is backfilled to the existing
--   username for every current row so nothing renders blank; "required for
--   new users" is enforced at the API layer instead (UserCreateRequest),
--   same as every other business-rule validation in this codebase.
--   username itself is unchanged and stays the unique login identifier
--   (ux_users_username, V2) - full_name is a separate display-only field.
-- =====================================================================

ALTER TABLE identity.users
    ADD COLUMN full_name  text,
    ADD COLUMN designation text;

UPDATE identity.users SET full_name = username WHERE full_name IS NULL;

COMMENT ON COLUMN identity.users.full_name IS 'Display name shown throughout the app (OPD/Diagnostics prints, Billing & Account, header) instead of the login username. Required for new users at the API layer.';
COMMENT ON COLUMN identity.users.designation IS 'Job title/designation, captured at user creation. Required for new users at the API layer.';
