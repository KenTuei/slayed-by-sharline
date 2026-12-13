CREATE TABLE auth_sessions (
    id uuid PRIMARY KEY,
    user_account_id uuid NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
    refresh_token_hash varchar(64) NOT NULL UNIQUE,
    auth_version integer NOT NULL,
    created_at timestamptz NOT NULL,
    last_activity_at timestamptz NOT NULL,
    absolute_expires_at timestamptz NOT NULL,
    CONSTRAINT auth_sessions_expiry_after_creation CHECK (absolute_expires_at > created_at)
);

CREATE INDEX auth_sessions_user_account_id_idx ON auth_sessions(user_account_id);
CREATE INDEX auth_sessions_absolute_expires_at_idx ON auth_sessions(absolute_expires_at);
