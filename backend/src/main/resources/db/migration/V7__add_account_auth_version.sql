ALTER TABLE user_accounts
    ADD COLUMN auth_version INTEGER NOT NULL DEFAULT 0;
