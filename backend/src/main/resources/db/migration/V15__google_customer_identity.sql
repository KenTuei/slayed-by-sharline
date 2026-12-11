CREATE TABLE user_external_identities (
    id uuid PRIMARY KEY,
    user_account_id uuid NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
    provider varchar(30) NOT NULL,
    subject varchar(255) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT user_external_identities_provider_subject_unique UNIQUE (provider, subject),
    CONSTRAINT user_external_identities_user_provider_unique UNIQUE (user_account_id, provider)
);
