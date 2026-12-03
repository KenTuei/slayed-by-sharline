CREATE TABLE user_accounts (
    id UUID PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    password_hash VARCHAR(512) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT user_accounts_email_unique UNIQUE (email),
    CONSTRAINT user_accounts_email_normalized CHECK (email = lower(email))
);

CREATE TABLE user_account_roles (
    user_account_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('CUSTOMER', 'ADMIN', 'OPERATIONS')),
    PRIMARY KEY (user_account_id, role)
);

CREATE INDEX user_account_roles_role_idx
    ON user_account_roles (role);
