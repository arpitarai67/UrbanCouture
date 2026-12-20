-- Up Migration
CREATE SEQUENCE order_number_seq START 1001;

CREATE TABLE orders (
  id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_number     TEXT NOT NULL UNIQUE
                   DEFAULT ('UC-' || nextval('order_number_seq')),
  user_id          BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status           VARCHAR(20) NOT NULL DEFAULT 'pending_payment',

  -- money, all in paise
  currency         CHAR(3) NOT NULL DEFAULT 'INR',
  subtotal         INTEGER NOT NULL CHECK (subtotal >= 0),
  discount         INTEGER NOT NULL DEFAULT 0 CHECK (discount >= 0),
  shipping_fee     INTEGER NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  total            INTEGER NOT NULL CHECK (total >= 0),

  -- shipping address snapshot (copied, not referenced)
  ship_name        VARCHAR(100) NOT NULL,
  ship_phone       VARCHAR(20)  NOT NULL,
  ship_line1       VARCHAR(200) NOT NULL,
  ship_line2       VARCHAR(200),
  ship_city        VARCHAR(100) NOT NULL,
  ship_state       VARCHAR(100) NOT NULL,
  ship_postal_code VARCHAR(12)  NOT NULL,
  ship_country     VARCHAR(60)  NOT NULL,

  -- lets a retried checkout request return the same order instead of a duplicate
  idempotency_key  VARCHAR(100),

  paid_at          TIMESTAMPTZ,
  shipped_at       TIMESTAMPTZ,
  delivered_at     TIMESTAMPTZ,
  cancelled_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT valid_order_status CHECK (status IN (
    'pending_payment', 'paid', 'processing', 'shipped', 'delivered',
    'cancelled', 'payment_failed', 'returned', 'refunded'
  )),
  CONSTRAINT total_adds_up CHECK (total = subtotal - discount + shipping_fee),
  UNIQUE (user_id, idempotency_key)
);

CREATE INDEX idx_orders_user_created ON orders(user_id, created_at DESC);
CREATE INDEX idx_orders_status       ON orders(status);

CREATE TRIGGER orders_updated_at_trigger
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TABLE order_items (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id          BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  variant_id        BIGINT REFERENCES product_variants(id) ON DELETE SET NULL,

  -- snapshot of what was bought, at the time it was bought
  product_name      VARCHAR(200) NOT NULL,
  product_slug      VARCHAR(200) NOT NULL,
  sku               VARCHAR(80)  NOT NULL,
  size              VARCHAR(30)  NOT NULL,
  color             VARCHAR(50),
  image_public_id   TEXT,

  original_price    INTEGER NOT NULL CHECK (original_price >= 0),
  discount_percent  SMALLINT NOT NULL DEFAULT 0,
  unit_price        INTEGER NOT NULL CHECK (unit_price >= 0),  -- what the customer paid per unit
  quantity          INTEGER NOT NULL CHECK (quantity > 0),
  line_total        INTEGER NOT NULL CHECK (line_total >= 0),

  CONSTRAINT line_total_matches CHECK (line_total = unit_price * quantity)
);

CREATE INDEX idx_order_items_order_id   ON order_items(order_id);
CREATE INDEX idx_order_items_variant_id ON order_items(variant_id);

-- Down Migration
DROP TABLE order_items;
DROP TRIGGER IF EXISTS orders_updated_at_trigger ON orders;
DROP TABLE orders;
DROP SEQUENCE order_number_seq;