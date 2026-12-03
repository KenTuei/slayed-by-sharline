CREATE TABLE customer_carts (
    id UUID PRIMARY KEY,
    customer_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT customer_carts_customer_unique UNIQUE (customer_id)
);

CREATE TABLE customer_cart_items (
    id UUID PRIMARY KEY,
    cart_id UUID NOT NULL REFERENCES customer_carts (id) ON DELETE CASCADE,
    variant_id UUID NOT NULL REFERENCES product_variants (id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    CONSTRAINT customer_cart_items_variant_unique UNIQUE (cart_id, variant_id)
);

CREATE TABLE customer_orders (
    id UUID PRIMARY KEY,
    customer_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE RESTRICT,
    order_reference VARCHAR(50) NOT NULL UNIQUE,
    status VARCHAR(30) NOT NULL CHECK (status IN ('PENDING_CONFIRMATION', 'CANCELLED')),
    customer_name VARCHAR(150) NOT NULL,
    customer_email VARCHAR(254) NOT NULL,
    customer_phone VARCHAR(30) NOT NULL,
    street_address VARCHAR(200) NOT NULL,
    area_estate VARCHAR(120) NOT NULL,
    building_or_landmark VARCHAR(200) NOT NULL,
    item_subtotal_kes NUMERIC(12, 2) NOT NULL CHECK (item_subtotal_kes >= 0),
    delivery_fee_kes NUMERIC(12, 2) CHECK (delivery_fee_kes >= 0),
    order_total_kes NUMERIC(12, 2) CHECK (order_total_kes >= 0),
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX customer_orders_customer_created_idx
    ON customer_orders (customer_id, created_at DESC);

CREATE TABLE customer_order_items (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES customer_orders (id) ON DELETE CASCADE,
    variant_id UUID NOT NULL REFERENCES product_variants (id) ON DELETE RESTRICT,
    product_name VARCHAR(200) NOT NULL,
    sku VARCHAR(100) NOT NULL,
    size_label VARCHAR(50),
    color_name VARCHAR(80),
    fulfillment_type VARCHAR(20) NOT NULL CHECK (fulfillment_type IN ('READY_STOCK', 'PREORDER')),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price_kes NUMERIC(12, 2) NOT NULL CHECK (unit_price_kes > 0),
    line_total_kes NUMERIC(12, 2) NOT NULL CHECK (line_total_kes > 0)
);

CREATE INDEX customer_order_items_order_idx
    ON customer_order_items (order_id);
