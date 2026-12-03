CREATE TABLE product_categories (
    id UUID PRIMARY KEY,
    slug VARCHAR(80) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    display_order INTEGER NOT NULL CHECK (display_order >= 0),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT product_categories_slug_format
        CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

INSERT INTO product_categories (id, slug, name, display_order) VALUES
    ('10000000-0000-4000-8000-000000000001', 'womens-shoes', 'Women''s Shoes', 1),
    ('10000000-0000-4000-8000-000000000002', 'mens-shoes', 'Men''s Shoes', 2),
    ('10000000-0000-4000-8000-000000000003', 'sporty-footwear', 'Sporty Footwear', 3),
    ('10000000-0000-4000-8000-000000000004', 'handbags', 'Handbags', 4);

CREATE TABLE products (
    id UUID PRIMARY KEY,
    category_id UUID NOT NULL REFERENCES product_categories (id) ON DELETE RESTRICT,
    slug VARCHAR(180) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('DRAFT', 'ACTIVE', 'INACTIVE')),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT products_slug_format
        CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

CREATE INDEX products_category_status_idx
    ON products (category_id, status);

CREATE TABLE product_variants (
    id UUID PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
    sku VARCHAR(100) NOT NULL UNIQUE,
    size_label VARCHAR(50),
    color_name VARCHAR(80),
    price_kes NUMERIC(12, 2) NOT NULL CHECK (price_kes > 0),
    stock_on_hand INTEGER NOT NULL DEFAULT 0 CHECK (stock_on_hand >= 0),
    preorder_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX product_variants_product_active_idx
    ON product_variants (product_id, active);

CREATE TABLE product_images (
    id UUID PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
    image_location VARCHAR(2048) NOT NULL,
    alt_text VARCHAR(255) NOT NULL,
    display_order INTEGER NOT NULL CHECK (display_order >= 0),
    CONSTRAINT product_images_product_order_unique UNIQUE (product_id, display_order)
);

CREATE TABLE curated_combinations (
    id UUID PRIMARY KEY,
    shoe_product_id UUID NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
    handbag_product_id UUID NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
    title VARCHAR(180) NOT NULL,
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INTEGER NOT NULL CHECK (display_order >= 0),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT curated_combinations_distinct_products
        CHECK (shoe_product_id <> handbag_product_id)
);

CREATE INDEX curated_combinations_active_order_idx
    ON curated_combinations (active, display_order);
