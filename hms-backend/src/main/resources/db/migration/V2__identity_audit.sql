-- =====================================================================
-- V2__identity_audit.sql  (reference foundation)
-- Identity (users/roles/permissions/sessions) and append-only audit logs.
-- =====================================================================

CREATE TABLE identity.users (
    id              uuid        NOT NULL DEFAULT gen_random_uuid(),
    username        text        NOT NULL,
    email           text,
    password_hash   text        NOT NULL,
    status          text        NOT NULL DEFAULT 'active',
    failed_attempts integer     NOT NULL DEFAULT 0,
    locked_until    timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now(),
    created_by      uuid,
    updated_by      uuid,
    active          boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_users        PRIMARY KEY (id),
    CONSTRAINT ux_users_username UNIQUE (username),
    CONSTRAINT ux_users_email    UNIQUE (email),
    CONSTRAINT ck_users_status   CHECK (status IN ('active','disabled','locked'))
);

CREATE TABLE identity.roles (
    id          uuid        NOT NULL DEFAULT gen_random_uuid(),
    name        text        NOT NULL,
    is_system   boolean     NOT NULL DEFAULT false,
    description text,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    created_by  uuid,
    updated_by  uuid,
    active      boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_roles      PRIMARY KEY (id),
    CONSTRAINT ux_roles_name UNIQUE (name)
);

CREATE TABLE identity.permissions (
    id          uuid        NOT NULL DEFAULT gen_random_uuid(),
    code        text        NOT NULL,
    description text,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    created_by  uuid,
    updated_by  uuid,
    active      boolean     NOT NULL DEFAULT true,
    CONSTRAINT pk_permissions      PRIMARY KEY (id),
    CONSTRAINT ux_permissions_code UNIQUE (code)
);

CREATE TABLE identity.user_roles (
    id       uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id  uuid NOT NULL,
    role_id  uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT pk_user_roles       PRIMARY KEY (id),
    CONSTRAINT fk_user_roles_user  FOREIGN KEY (user_id) REFERENCES identity.users (id) ON DELETE RESTRICT,
    CONSTRAINT fk_user_roles_role  FOREIGN KEY (role_id) REFERENCES identity.roles (id) ON DELETE RESTRICT,
    CONSTRAINT ux_user_roles       UNIQUE (user_id, role_id)
);
CREATE INDEX ix_user_roles_user_id ON identity.user_roles (user_id);
CREATE INDEX ix_user_roles_role_id ON identity.user_roles (role_id);

CREATE TABLE identity.role_permissions (
    id            uuid NOT NULL DEFAULT gen_random_uuid(),
    role_id       uuid NOT NULL,
    permission_id uuid NOT NULL,
    created_at    timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT pk_role_permissions      PRIMARY KEY (id),
    CONSTRAINT fk_role_permissions_role FOREIGN KEY (role_id)       REFERENCES identity.roles (id)       ON DELETE RESTRICT,
    CONSTRAINT fk_role_permissions_perm FOREIGN KEY (permission_id) REFERENCES identity.permissions (id) ON DELETE RESTRICT,
    CONSTRAINT ux_role_permissions      UNIQUE (role_id, permission_id)
);
CREATE INDEX ix_role_permissions_role_id ON identity.role_permissions (role_id);
CREATE INDEX ix_role_permissions_permission_id ON identity.role_permissions (permission_id);

CREATE TABLE identity.login_history (
    id          uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL,
    event       text NOT NULL,
    ip_address  inet,
    device_info text,
    created_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT pk_login_history      PRIMARY KEY (id),
    CONSTRAINT fk_login_history_user FOREIGN KEY (user_id) REFERENCES identity.users (id) ON DELETE RESTRICT,
    CONSTRAINT ck_login_history_event CHECK (event IN ('login','logout','failed_login'))
);
CREATE INDEX ix_login_history_user_id ON identity.login_history (user_id);

CREATE TABLE identity.refresh_tokens (
    id         uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id    uuid NOT NULL,
    token_hash text NOT NULL,
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT pk_refresh_tokens        PRIMARY KEY (id),
    CONSTRAINT fk_refresh_tokens_user   FOREIGN KEY (user_id) REFERENCES identity.users (id) ON DELETE RESTRICT,
    CONSTRAINT ux_refresh_tokens_hash   UNIQUE (token_hash)
);
CREATE INDEX ix_refresh_tokens_user_id ON identity.refresh_tokens (user_id);

-- Append-only audit logs
CREATE TABLE audit.audit_logs (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid, role text, module text, action text, screen text,
    ip_address inet, device_info text,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT pk_audit_logs PRIMARY KEY (id)
);
CREATE INDEX ix_audit_logs_created_at ON audit.audit_logs (created_at);

CREATE TABLE audit.data_change_logs (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    entity text NOT NULL, entity_id uuid NOT NULL, field text NOT NULL,
    old_value jsonb, new_value jsonb, changed_by uuid,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT pk_data_change_logs PRIMARY KEY (id)
);
CREATE INDEX ix_data_change_logs_entity ON audit.data_change_logs (entity, entity_id);

CREATE TABLE audit.security_logs (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    event text NOT NULL, user_id uuid, ip_address inet,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT pk_security_logs PRIMARY KEY (id)
);

CREATE TABLE audit.medical_access_logs (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    accessor_user_id uuid, patient_id uuid, data_type text,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT pk_medical_access_logs PRIMARY KEY (id)
);
CREATE INDEX ix_medical_access_logs_patient ON audit.medical_access_logs (patient_id);

CREATE TABLE audit.error_logs (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    error_ref text, message text, module text, system_status text,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT pk_error_logs PRIMARY KEY (id)
);

GRANT USAGE ON SCHEMA identity TO hms_app;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA identity TO hms_app;
GRANT INSERT ON ALL TABLES IN SCHEMA audit TO hms_app;
