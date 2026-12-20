-- Up Migration
CREATE TABLE product_variants (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id      BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size            VARCHAR(30) NOT NULL,
  color           VARCHAR(50),
  sku             VARCHAR(80) NOT NULL UNIQUE,
  stock_quantity  INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_product_variants_product_id ON product_variants(product_id);

CREATE TABLE product_images (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id  BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  public_id   TEXT NOT NULL,
  alt_text    VARCHAR(255),
  position    SMALLINT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE (product_id, position)
);

CREATE INDEX idx_product_images_product_id ON product_images(product_id);

-- Down Migration
DROP TABLE product_images;
DROP TABLE product_variants;