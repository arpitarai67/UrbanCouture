import "dotenv/config";
import fs from "fs/promises";
import path from "path";
import pool from "../config/db.js";

const CATEGORIES = [
  { name: "Women", slug: "women" },
  { name: "Men", slug: "men" },
  { name: "Kids", slug: "kids" },
  { name: "Beauty", slug: "beauty" },
];

// Variants are decided by category, so products.json stays small
const SIZES = {
  women: ["XS", "S", "M", "L", "XL"],
  men: ["S", "M", "L", "XL"],
  kids: ["2-3Y", "4-5Y", "6-7Y", "8-9Y"],
  beauty: ["Standard"],
};

const STOCK_PER_VARIANT = 10;

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const readJson = async (p) => JSON.parse(await fs.readFile(path.resolve(p), "utf-8"));

const products = await readJson("seed/products.json");
const manifest = await readJson("seed/manifest.json");

const client = await pool.connect();

try {
  await client.query("BEGIN");

  // 1. Categories: insert, or leave alone if they already exist
  for (const c of CATEGORIES) {
    await client.query(
      `INSERT INTO categories (name, slug) VALUES ($1, $2)
       ON CONFLICT (slug) DO NOTHING`,
      [c.name, c.slug]
    );
  }

  const { rows: catRows } = await client.query(`SELECT id, slug FROM categories`);
  const categoryId = Object.fromEntries(catRows.map((r) => [r.slug, r.id]));

  let created = 0;

  // 2. Products, images, variants
  for (const [categorySlug, items] of Object.entries(products)) {
    for (const item of items) {
      const slug = slugify(item.name);
      const publicId = manifest[`${categorySlug}/${item.image}`];

      if (!publicId) {
        throw new Error(`No manifest entry for ${categorySlug}/${item.image}`);
      }

      const description = `${item.name}. Part of the Urban Couture ${categorySlug} collection.`;

      // Insert the product; if the slug exists, update it instead (re-runnable)
      const { rows } = await client.query(
        `INSERT INTO products (category_id, name, slug, description, price, status)
         VALUES ($1, $2, $3, $4, $5, 'active')
         ON CONFLICT (slug) DO UPDATE
           SET name = EXCLUDED.name,
               description = EXCLUDED.description,
               price = EXCLUDED.price
         RETURNING id`,
        [categoryId[categorySlug], item.name, slug, description, item.price * 100]
      );
      const productId = rows[0].id;

      // Image at position 0 (the card image)
      await client.query(
        `INSERT INTO product_images (product_id, public_id, alt_text, position)
         VALUES ($1, $2, $3, 0)
         ON CONFLICT (product_id, position) DO UPDATE
           SET public_id = EXCLUDED.public_id, alt_text = EXCLUDED.alt_text`,
        [productId, publicId, item.name]
      );

      // One variant per size
      for (const size of SIZES[categorySlug]) {
        const sku = `${categorySlug[0]}-${slug}-${size}`.toUpperCase();
        await client.query(
          `INSERT INTO product_variants (product_id, size, color, sku, stock_quantity)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (sku) DO NOTHING`,
          [productId, size, item.color ?? null, sku, STOCK_PER_VARIANT]
        );
      }

      created++;
    }
  }

  await client.query("COMMIT");
  console.log(`Seeded ${created} products.`);
} catch (error) {
  await client.query("ROLLBACK");
  console.error("Seed failed, nothing was saved:", error.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}