-- Up Migration
CREATE TABLE payments (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id      BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider      VARCHAR(20) NOT NULL DEFAULT 'mock',
  provider_ref  TEXT NOT NULL UNIQUE,
  amount        INTEGER NOT NULL CHECK (amount >= 0),
  status        VARCHAR(20) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_payment_status CHECK (status IN ('succeeded', 'failed'))
);
CREATE INDEX idx_payments_order_id ON payments(order_id);

-- Down Migration
DROP TABLE payments;