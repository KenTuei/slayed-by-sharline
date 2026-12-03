CREATE TABLE personal_order_requests (
    id UUID PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    phone_number VARCHAR(32) NOT NULL,
    email VARCHAR(254),
    description VARCHAR(2000) NOT NULL,
    reference_url VARCHAR(2048),
    submitted_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX personal_order_requests_submitted_at_idx
    ON personal_order_requests (submitted_at DESC);
