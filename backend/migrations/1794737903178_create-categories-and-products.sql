-- Up Migration
CREATE TABLE categories (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        VARCHAR(100) NOT NULL UNIQUE,
  slug        VARCHAR(100) NOT NULL UNIQUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id       BIGINT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name              VARCHAR(200) NOT NULL,
  slug              VARCHAR(200) NOT NULL UNIQUE,
  description       TEXT,
  price             INTEGER NOT NULL CHECK (price >= 0),          -- in paise
  discount_percent  SMALLINT NOT NULL DEFAULT 0
                    CHECK (discount_percent BETWEEN 0 AND 90),
  status            VARCHAR(20) NOT NULL DEFAULT 'draft',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT valid_product_status
    CHECK (status IN ('draft', 'active', 'discontinued'))
);

CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_status      ON products(status);

CREATE TRIGGER products_updated_at_trigger
BEFORE UPDATE ON products
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

-- Down Migration
DROP TRIGGER IF EXISTS products_updated_at_trigger ON products;
DROP TABLE products;
DROP TABLE categories;