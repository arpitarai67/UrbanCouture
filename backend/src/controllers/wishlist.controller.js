import pool from "../config/db.js";
import { addWishlistSchema, productIdSchema } from "../validators/wishlist.validator.js";

const buildWishlist = async (userId) => {
  const { rows } = await pool.query(
    `SELECT
       w.id,
       p.id AS product_id, p.name, p.slug, p.price, p.discount_percent,
       ROUND(p.price * (100 - p.discount_percent) / 100.0)::int AS unit_price,
       (SELECT pi.public_id FROM product_images pi
         WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1) AS image,
       EXISTS (SELECT 1 FROM product_variants v
                WHERE v.product_id = p.id AND v.stock_quantity > 0) AS in_stock,
       (SELECT v.id FROM product_variants v
         WHERE v.product_id = p.id AND v.size = 'Standard' AND v.stock_quantity > 0
         LIMIT 1) AS quick_add_variant_id
     FROM wishlist_items w
     JOIN products p ON p.id = w.product_id
     WHERE w.user_id = $1 AND p.status = 'active'
     ORDER BY w.created_at DESC, w.id DESC`,
    [userId]
  );

  const items = rows.map((r) => ({
    id: r.id,
    product_id: r.product_id,
    name: r.name,
    slug: r.slug,
    price: r.price,
    discount_percent: r.discount_percent,
    unit_price: r.unit_price,
    image: r.image,
    in_stock: r.in_stock,
    quick_add_variant_id: r.quick_add_variant_id, // null unless the product has one "Standard" variant
  }));

  return { items, count: items.length };
};

export const getWishlist = async (req, res) => {
  try {
    return res.status(200).json({ success: true, data: await buildWishlist(req.user.id) });
  } catch (error) {
    console.error("getWishlist error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const addToWishlist = async (req, res) => {
  try {
    const parsed = addWishlistSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.issues,
      });
    }
    const { product_id } = parsed.data;

    const product = await pool.query(
      `SELECT 1 FROM products WHERE id = $1 AND status = 'active'`,
      [product_id]
    );
    if (product.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Product not available" });
    }

    await pool.query(
      `INSERT INTO wishlist_items (user_id, product_id) VALUES ($1, $2)
       ON CONFLICT (user_id, product_id) DO NOTHING`,
      [req.user.id, product_id]
    );

    return res.status(201).json({ success: true, data: await buildWishlist(req.user.id) });
  } catch (error) {
    console.error("addToWishlist error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const removeFromWishlist = async (req, res) => {
  try {
    const parsed = productIdSchema.safeParse(req.params.productId);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.issues,
      });
    }

    // user_id is in the WHERE, so you can only ever delete your own rows
    await pool.query(
      `DELETE FROM wishlist_items WHERE user_id = $1 AND product_id = $2`,
      [req.user.id, parsed.data]
    );

    // Removing something that isn't there is fine: the end state is what the client wanted
    return res.status(200).json({ success: true, data: await buildWishlist(req.user.id) });
  } catch (error) {
    console.error("removeFromWishlist error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};