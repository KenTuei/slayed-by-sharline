CREATE TABLE customer_cart_merges (
    id UUID PRIMARY KEY,
    customer_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE CASCADE,
    merge_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT customer_cart_merges_customer_merge_unique UNIQUE (customer_id, merge_id)
);
