import pool from "../config/db.js";
import {
  addItemSchema,
  updateItemSchema,
  itemIdSchema,
} from "../validators/cart.validator.js";
import { calcShipping, FREE_SHIPPING_THRESHOLD } from "../utils/shipping.js";

const MAX_PER_LINE = 10;

/* ---------- Helper: build the cart the client sees ---------- */

const buildCart = async (userId) => {
  const { rows } = await pool.query(
    `SELECT
       ci.id,
       ci.quantity,
       v.id AS variant_id, v.size, v.color, v.stock_quantity,
       p.name, p.slug, p.price, p.discount_percent,
       ROUND(p.price * (100 - p.discount_percent) / 100.0)::int AS unit_price,
       (p.status = 'active' AND v.stock_quantity > 0) AS available,
       (SELECT pi.public_id FROM product_images pi
         WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1) AS image
     FROM carts c
     JOIN cart_items ci       ON ci.cart_id = c.id
     JOIN product_variants v  ON v.id = ci.variant_id
     JOIN products p          ON p.id = v.product_id
     WHERE c.user_id = $1
     ORDER BY ci.created_at DESC, ci.id DESC`,
    [userId]
  );

  const items = rows.map((r) => ({
    id: r.id,
    quantity: r.quantity,
    variant: { id: r.variant_id, size: r.size, color: r.color, stock: r.stock_quantity },
    product: { name: r.name, slug: r.slug, image: r.image },
    price: r.price,
    discount_percent: r.discount_percent,
    unit_price: r.unit_price,
    line_total: r.unit_price * r.quantity,
    available: r.available,
  }));

  // Totals count only items that can actually be bought
  const buyable = items.filter((i) => i.available);
  const subtotal = buyable.reduce((s, i) => s + i.price * i.quantity, 0);
  const total = buyable.reduce((s, i) => s + i.line_total, 0);

  const shipping_fee = calcShipping(total);

  return {
    items,
    item_count: items.reduce((s, i) => s + i.quantity, 0),
    subtotal,
    discount: subtotal - total,
    total,                                   // goods after discount
    shipping_fee,
    grand_total: total + shipping_fee,       // what the customer pays
    amount_to_free_shipping:
      total > 0 && total < FREE_SHIPPING_THRESHOLD ? FREE_SHIPPING_THRESHOLD - total : 0,
  };
};

/* ---------- GET /api/cart ---------- */

export const getCart = async (req, res) => {
  try {
    return res.status(200).json({ success: true, data: await buildCart(req.user.id) });
  } catch (error) {
    console.error("getCart error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/* ---------- POST /api/cart/items ---------- */

export const addItem = async (req, res) => {
  try {
    const parsed = addItemSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.issues,
      });
    }
    const { variant_id, quantity } = parsed.data;
    const userId = req.user.id;

    // 1. The variant must exist and belong to an active product
    const variantResult = await pool.query(
      `SELECT v.stock_quantity
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       WHERE v.id = $1 AND p.status = 'active'`,
      [variant_id]
    );
    const variant = variantResult.rows[0];

    if (!variant) {
      return res.status(404).json({ success: false, message: "Product not available" });
    }

    // 2. Find or create this user's cart
    const cartResult = await pool.query(
      `INSERT INTO carts (user_id) VALUES ($1)
       ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW()
       RETURNING id`,
      [userId]
    );
    const cartId = cartResult.rows[0].id;

    // 3. How many of this variant are already in the cart?
    const existingResult = await pool.query(
      `SELECT quantity FROM cart_items WHERE cart_id = $1 AND variant_id = $2`,
      [cartId, variant_id]
    );
    const already = existingResult.rows[0]?.quantity ?? 0;
    const newQuantity = already + quantity;
    const limit = Math.min(variant.stock_quantity, MAX_PER_LINE);

    if (newQuantity > limit) {
      return res.status(409).json({
        success: false,
        message:
          variant.stock_quantity === 0
            ? "This size is sold out"
            : `You can add at most ${limit} of this item (you already have ${already})`,
      });
    }

    // 4. Insert, or raise the quantity if the row exists
    await pool.query(
      `INSERT INTO cart_items (cart_id, variant_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (cart_id, variant_id) DO UPDATE SET quantity = EXCLUDED.quantity`,
      [cartId, variant_id, newQuantity]
    );

    return res.status(201).json({ success: true, data: await buildCart(userId) });
  } catch (error) {
    console.error("addItem error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/* ---------- PATCH /api/cart/items/:id ---------- */

export const updateItem = async (req, res) => {
  try {
    const idResult = itemIdSchema.safeParse(req.params.id);
    const bodyResult = updateItemSchema.safeParse(req.body);

    if (!idResult.success || !bodyResult.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: bodyResult.success ? idResult.error.issues : bodyResult.error.issues,
      });
    }

    const itemId = idResult.data;
    const { quantity } = bodyResult.data;
    const userId = req.user.id;

    // Ownership: the item must sit in THIS user's cart
    const found = await pool.query(
      `SELECT v.stock_quantity
       FROM cart_items ci
       JOIN carts c            ON c.id = ci.cart_id
       JOIN product_variants v ON v.id = ci.variant_id
       WHERE ci.id = $1 AND c.user_id = $2`,
      [itemId, userId]
    );

    if (found.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Cart item not found" });
    }

    const limit = Math.min(found.rows[0].stock_quantity, MAX_PER_LINE);
    if (quantity > limit) {
      return res.status(409).json({
        success: false,
        message: limit === 0 ? "This size is sold out" : `Only ${limit} available`,
      });
    }

    await pool.query(`UPDATE cart_items SET quantity = $1 WHERE id = $2`, [quantity, itemId]);

    return res.status(200).json({ success: true, data: await buildCart(userId) });
  } catch (error) {
    console.error("updateItem error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/* ---------- DELETE /api/cart/items/:id ---------- */

export const removeItem = async (req, res) => {
  try {
    const idResult = itemIdSchema.safeParse(req.params.id);
    if (!idResult.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: idResult.error.issues,
      });
    }

    const result = await pool.query(
      `DELETE FROM cart_items ci
       USING carts c
       WHERE ci.id = $1 AND ci.cart_id = c.id AND c.user_id = $2`,
      [idResult.data, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Cart item not found" });
    }

    return res.status(200).json({ success: true, data: await buildCart(req.user.id) });
  } catch (error) {
    console.error("removeItem error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};