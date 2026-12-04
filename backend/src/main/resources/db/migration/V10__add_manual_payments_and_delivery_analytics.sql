ALTER TABLE customer_orders
    ADD COLUMN delivered_at TIMESTAMPTZ;

ALTER TABLE customer_orders
    DROP CONSTRAINT customer_orders_status_check;

ALTER TABLE customer_orders
    ADD CONSTRAINT customer_orders_status_check
        CHECK (status IN (
            'PENDING_CONFIRMATION',
            'CONFIRMED',
            'PROCESSING',
            'READY_FOR_DISPATCH',
            'OUT_FOR_DELIVERY',
            'DELIVERED',
            'CANCELLED'
        ));

ALTER TABLE customer_order_items
    ADD COLUMN category_name_snapshot VARCHAR(100);

CREATE TABLE customer_order_payments (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES customer_orders (id) ON DELETE RESTRICT,
    method VARCHAR(30) NOT NULL
        CHECK (method IN ('CASH_ON_DELIVERY', 'MPESA_MANUAL', 'BANK_TRANSFER', 'OTHER')),
    amount_kes NUMERIC(12, 2) NOT NULL CHECK (amount_kes > 0),
    transaction_reference VARCHAR(150),
    idempotency_key UUID NOT NULL,
    recorded_by_user_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE RESTRICT,
    confirmed_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT customer_order_payments_idempotency_unique
        UNIQUE (order_id, idempotency_key)
);

CREATE UNIQUE INDEX customer_order_payments_reference_unique
    ON customer_order_payments (method, lower(transaction_reference))
    WHERE transaction_reference IS NOT NULL;

CREATE INDEX customer_order_payments_order_confirmed_idx
    ON customer_order_payments (order_id, confirmed_at);

CREATE INDEX customer_order_payments_confirmed_idx
    ON customer_order_payments (confirmed_at);

CREATE TABLE customer_order_payment_audit (
    id UUID PRIMARY KEY,
    payment_id UUID NOT NULL REFERENCES customer_order_payments (id) ON DELETE RESTRICT,
    event_type VARCHAR(30) NOT NULL CHECK (event_type = 'PAYMENT_RECORDED'),
    method VARCHAR(30) NOT NULL,
    amount_kes NUMERIC(12, 2) NOT NULL CHECK (amount_kes > 0),
    actor_user_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE RESTRICT,
    occurred_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT customer_order_payment_audit_event_unique
        UNIQUE (payment_id, event_type)
);

CREATE TABLE customer_order_status_history (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES customer_orders (id) ON DELETE RESTRICT,
    from_status VARCHAR(30),
    to_status VARCHAR(30) NOT NULL,
    actor_user_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE RESTRICT,
    changed_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT customer_order_status_history_to_status_check
        CHECK (to_status IN (
            'CONFIRMED',
            'PROCESSING',
            'READY_FOR_DISPATCH',
            'OUT_FOR_DELIVERY',
            'DELIVERED'
        ))
);

CREATE INDEX customer_order_status_history_order_changed_idx
    ON customer_order_status_history (order_id, changed_at);

CREATE INDEX customer_order_status_history_actor_changed_idx
    ON customer_order_status_history (actor_user_id, changed_at);
