ALTER TABLE user_accounts ADD COLUMN phone_number varchar(20);
ALTER TABLE user_accounts ADD COLUMN email_verified boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX user_accounts_phone_number_unique ON user_accounts(phone_number) WHERE phone_number IS NOT NULL;

CREATE TABLE customer_email_verification_tokens (
    id uuid PRIMARY KEY,
    user_account_id uuid NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
    token_hash varchar(64) NOT NULL UNIQUE,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL,
    used_at timestamptz
);
CREATE INDEX customer_email_verification_user_idx ON customer_email_verification_tokens(user_account_id);
