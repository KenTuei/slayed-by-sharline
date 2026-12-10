ALTER TABLE products
    ADD COLUMN short_description VARCHAR(500),
    ADD COLUMN material VARCHAR(120),
    ADD COLUMN product_colour VARCHAR(120),
    ADD COLUMN design VARCHAR(160),
    ADD COLUMN fit VARCHAR(160),
    ADD COLUMN occasion VARCHAR(160),
    ADD COLUMN care_instructions VARCHAR(1000),
    ADD COLUMN new_arrival BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN featured BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN storefront_visible BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE products DROP CONSTRAINT products_status_check;
ALTER TABLE products ADD CONSTRAINT products_status_check
    CHECK (status IN ('DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED'));

CREATE INDEX products_merchandising_status_idx
    ON products (status, storefront_visible, new_arrival, featured);

CREATE TABLE catalogue_inventory_settings (
    id SMALLINT PRIMARY KEY CHECK (id = 1),
    low_stock_threshold INTEGER NOT NULL CHECK (low_stock_threshold >= 0),
    updated_at TIMESTAMPTZ NOT NULL
);

INSERT INTO catalogue_inventory_settings (id, low_stock_threshold, updated_at)
VALUES (1, 5, CURRENT_TIMESTAMP);

CREATE TABLE inventory_adjustments (
    id UUID PRIMARY KEY,
    variant_id UUID NOT NULL REFERENCES product_variants (id) ON DELETE RESTRICT,
    previous_stock INTEGER NOT NULL CHECK (previous_stock >= 0),
    new_stock INTEGER NOT NULL CHECK (new_stock >= 0),
    reason VARCHAR(300) NOT NULL CHECK (length(trim(reason)) > 0),
    adjusted_by_user_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE RESTRICT,
    adjusted_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT inventory_adjustments_stock_changed CHECK (previous_stock <> new_stock)
);

CREATE INDEX inventory_adjustments_variant_adjusted_idx
    ON inventory_adjustments (variant_id, adjusted_at DESC);
CREATE INDEX inventory_adjustments_actor_adjusted_idx
    ON inventory_adjustments (adjusted_by_user_id, adjusted_at DESC);
