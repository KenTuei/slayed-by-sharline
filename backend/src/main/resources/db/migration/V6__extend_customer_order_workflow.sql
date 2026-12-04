ALTER TABLE customer_orders
    DROP CONSTRAINT customer_orders_status_check;

ALTER TABLE customer_orders
    ADD CONSTRAINT customer_orders_status_check
        CHECK (status IN (
            'PENDING_CONFIRMATION',
            'CONFIRMED',
            'PROCESSING',
            'READY_FOR_DISPATCH',
            'CANCELLED'
        ));
