ALTER TABLE product_variants
    ADD COLUMN unit_cost_kes NUMERIC(12, 2)
        CHECK (unit_cost_kes IS NULL OR unit_cost_kes >= 0);

ALTER TABLE customer_order_items
    ADD COLUMN unit_cost_kes NUMERIC(12, 2)
        CHECK (unit_cost_kes IS NULL OR unit_cost_kes >= 0);
