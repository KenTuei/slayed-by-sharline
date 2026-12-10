CREATE TABLE customer_wishlist_items (
    id UUID PRIMARY KEY,
    customer_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT customer_wishlist_product_unique UNIQUE (customer_id, product_id)
);

CREATE INDEX customer_wishlist_customer_created_idx
    ON customer_wishlist_items (customer_id, created_at DESC);

CREATE TABLE customer_product_reviews (
    id UUID PRIMARY KEY,
    customer_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE RESTRICT,
    product_id UUID NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
    order_id UUID NOT NULL REFERENCES customer_orders (id) ON DELETE RESTRICT,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title VARCHAR(120) NOT NULL,
    review_text VARCHAR(2000) NOT NULL,
    moderation_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    moderated_at TIMESTAMPTZ,
    CONSTRAINT customer_product_order_review_unique UNIQUE (customer_id, product_id, order_id),
    CONSTRAINT customer_product_review_moderation_check
        CHECK (moderation_status IN ('PENDING', 'APPROVED', 'REJECTED'))
);

CREATE INDEX customer_product_reviews_customer_created_idx
    ON customer_product_reviews (customer_id, created_at DESC);

CREATE INDEX customer_product_reviews_moderation_idx
    ON customer_product_reviews (moderation_status, created_at DESC);

CREATE TABLE customer_addresses (
    id UUID PRIMARY KEY,
    customer_id UUID NOT NULL REFERENCES user_accounts (id) ON DELETE CASCADE,
    label VARCHAR(60) NOT NULL,
    customer_phone VARCHAR(30) NOT NULL,
    street_address VARCHAR(255) NOT NULL,
    area_estate VARCHAR(160) NOT NULL,
    building_or_landmark VARCHAR(160) NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX customer_addresses_customer_idx ON customer_addresses (customer_id, is_default DESC, created_at);
