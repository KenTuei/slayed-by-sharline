CREATE TABLE operations_price_changes (
    id UUID PRIMARY KEY,
    variant_id UUID NOT NULL REFERENCES product_variants (id) ON DELETE RESTRICT,
    previous_price_kes NUMERIC(12,2) NOT NULL CHECK (previous_price_kes >= 0),
    new_price_kes NUMERIC(12,2) NOT NULL CHECK (new_price_kes >= 0),
    changed_by_user_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE RESTRICT,
    changed_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT operations_price_changed CHECK (previous_price_kes <> new_price_kes)
);
CREATE INDEX operations_price_changes_changed_at_idx ON operations_price_changes (changed_at DESC);

CREATE TABLE operations_offers (
    id UUID PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    discount_type VARCHAR(10) NOT NULL CHECK (discount_type IN ('PERCENT', 'FIXED')),
    discount_value NUMERIC(12,2) NOT NULL CHECK (discount_value > 0),
    product_id UUID REFERENCES products (id) ON DELETE RESTRICT,
    variant_id UUID REFERENCES product_variants (id) ON DELETE RESTRICT,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by_user_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT operations_offer_target CHECK (product_id IS NOT NULL OR variant_id IS NOT NULL),
    CONSTRAINT operations_offer_period CHECK (ends_at > starts_at),
    CONSTRAINT operations_offer_percent CHECK (discount_type <> 'PERCENT' OR discount_value < 100)
);
CREATE INDEX operations_offers_active_period_idx ON operations_offers (active, starts_at, ends_at);
CREATE INDEX operations_offers_product_idx ON operations_offers (product_id);
CREATE INDEX operations_offers_variant_idx ON operations_offers (variant_id);

CREATE TABLE operations_offer_events (
    id UUID PRIMARY KEY,
    offer_id UUID NOT NULL REFERENCES operations_offers (id) ON DELETE RESTRICT,
    action VARCHAR(20) NOT NULL CHECK (action IN ('CREATED', 'ACTIVATED', 'DEACTIVATED')),
    changed_by_user_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE RESTRICT,
    changed_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX operations_offer_events_changed_at_idx ON operations_offer_events (changed_at DESC);

CREATE TABLE operations_issues (
    id UUID PRIMARY KEY,
    order_id UUID REFERENCES customer_orders (id) ON DELETE RESTRICT,
    title VARCHAR(180) NOT NULL,
    details VARCHAR(2000) NOT NULL,
    status VARCHAR(12) NOT NULL CHECK (status IN ('OPEN', 'RESOLVED')),
    created_by_user_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE RESTRICT,
    resolved_by_user_id UUID REFERENCES user_accounts (id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX operations_issues_status_updated_idx ON operations_issues (status, updated_at DESC);

CREATE TABLE operations_issue_events (
    id UUID PRIMARY KEY,
    issue_id UUID NOT NULL REFERENCES operations_issues (id) ON DELETE RESTRICT,
    action VARCHAR(20) NOT NULL CHECK (action IN ('CREATED', 'RESOLVED', 'REOPENED')),
    changed_by_user_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE RESTRICT,
    changed_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX operations_issue_events_changed_at_idx ON operations_issue_events (changed_at DESC);
