import crypto from "crypto";
import { z } from "zod";
import pool from "../config/db.js";
import { calcShipping } from "../utils/shipping.js";

class CheckoutError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const checkoutSchema = z.object({
  address_id: z.coerce.number().int().positive(),
  idempotency_key: z.string().trim().min(1).max(100).optional(),
});

const orderNumberSchema = z.string().regex(/^UC-\d+$/);

/* ---------- POST /api/orders/checkout ----------
   Turns the cart into a pending_payment order: snapshots prices and the
   address, reserves stock, and empties the cart. Paying happens next. */

export const checkout = async (req, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.issues,
    });
  }
  const { address_id, idempotency_key } = parsed.data;
  const userId = req.user.id;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // A retried request (double-click, flaky network) gets the same order back
    if (idempotency_key) {
      const { rows } = await client.query(
        `SELECT order_number, total, status FROM orders WHERE user_id = $1 AND idempotency_key = $2`,
        [userId, idempotency_key]
      );
      if (rows[0]) {
        await client.query("COMMIT");
        return res.status(200).json({ success: true, data: rows[0] });
      }
    }

    const { rows: [address] } = await client.query(
      `SELECT full_name, phone, line1, line2, city, state, postal_code, country
       FROM addresses WHERE id = $1 AND user_id = $2`,
      [address_id, userId]
    );
    if (!address) throw new CheckoutError(404, "Address not found");

    // Lock the variant rows so two checkouts can't oversell the same stock
    const { rows: items } = await client.query(
      `SELECT ci.id AS cart_item_id, ci.quantity,
              v.id AS variant_id, v.sku, v.size, v.color, v.stock_quantity,
              p.name, p.slug, p.price, p.discount_percent,
              ROUND(p.price * (100 - p.discount_percent) / 100.0)::int AS unit_price,
              (SELECT pi.public_id FROM product_images pi
                WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1) AS image
       FROM carts c
       JOIN cart_items ci      ON ci.cart_id = c.id
       JOIN product_variants v ON v.id = ci.variant_id
       JOIN products p         ON p.id = v.product_id
       WHERE c.user_id = $1 AND p.status = 'active'
       ORDER BY ci.id
       FOR UPDATE OF v`,
      [userId]
    );

    const buyable = items.filter((i) => i.stock_quantity > 0);
    if (buyable.length === 0) throw new CheckoutError(400, "Your cart has nothing to buy");

    const short = buyable.find((i) => i.quantity > i.stock_quantity);
    if (short) {
      throw new CheckoutError(
        409,
        `Only ${short.stock_quantity} left of ${short.name} (${short.size}). Please update your cart.`
      );
    }

    // Same maths as the cart, so the customer pays what they saw
    const subtotal = buyable.reduce((s, i) => s + i.price * i.quantity, 0);
    const goods = buyable.reduce((s, i) => s + i.unit_price * i.quantity, 0);
    const shipping = calcShipping(goods);

    const { rows: [order] } = await client.query(
      `INSERT INTO orders (user_id, subtotal, discount, shipping_fee, total,
         ship_name, ship_phone, ship_line1, ship_line2, ship_city, ship_state,
         ship_postal_code, ship_country, idempotency_key)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING id, order_number, total, status`,
      [userId, subtotal, subtotal - goods, shipping, goods + shipping,
       address.full_name, address.phone, address.line1, address.line2, address.city,
       address.state, address.postal_code, address.country, idempotency_key ?? null]
    );

    for (const i of buyable) {
      await client.query(
        `INSERT INTO order_items (order_id, variant_id, product_name, product_slug, sku, size,
           color, image_public_id, original_price, discount_percent, unit_price, quantity, line_total)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [order.id, i.variant_id, i.name, i.slug, i.sku, i.size, i.color, i.image,
         i.price, i.discount_percent, i.unit_price, i.quantity, i.unit_price * i.quantity]
      );
      // Reserve the stock now; cancelling the order gives it back
      await client.query(
        `UPDATE product_variants SET stock_quantity = stock_quantity - $1 WHERE id = $2`,
        [i.quantity, i.variant_id]
      );
    }

    await client.query(`DELETE FROM cart_items WHERE id = ANY($1::bigint[])`, [
      buyable.map((i) => i.cart_item_id),
    ]);
    await client.query("COMMIT");

    const { id, ...data } = order;
    return res.status(201).json({ success: true, data });
  } catch (error) {
    await client.query("ROLLBACK");
    if (error instanceof CheckoutError) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    console.error("checkout error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  } finally {
    client.release();
  }
};

/* ---------- GET /api/orders/:orderNumber ---------- */

export const getOrder = async (req, res) => {
  if (!orderNumberSchema.safeParse(req.params.orderNumber).success) {
    return res.status(404).json({ success: false, message: "Order not found" });
  }
  try {
    const { rows: [order] } = await pool.query(
      `SELECT id, order_number, status, subtotal, discount, shipping_fee, total,
              ship_name, ship_line1, ship_line2, ship_city, ship_state, ship_postal_code,
              paid_at, created_at
       FROM orders WHERE order_number = $1 AND user_id = $2`,
      [req.params.orderNumber, req.user.id]
    );
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    const { rows: items } = await pool.query(
      `SELECT product_name, product_slug, size, color, image_public_id, unit_price, quantity, line_total
       FROM order_items WHERE order_id = $1 ORDER BY id`,
      [order.id]
    );
    const { id, ...rest } = order;
    return res.status(200).json({ success: true, data: { ...rest, items } });
  } catch (error) {
    console.error("getOrder error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/* ---------- POST /api/orders/:orderNumber/pay ---------- */

export const payOrder = async (req, res) => {
  if (process.env.PAYMENT_MODE !== "mock") {
    return res.status(403).json({ success: false, message: "Mock payments are disabled" });
  }
  const outcome = req.body?.outcome === "fail" ? "failed" : "succeeded";

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Lock the order row: a double-click can't pay twice
    const { rows } = await client.query(
      `SELECT id, status, total FROM orders
       WHERE order_number = $1 AND user_id = $2 FOR UPDATE`,
      [req.params.orderNumber, req.user.id]
    );
    const order = rows[0];
    if (!order) throw new CheckoutError(404, "Order not found");
    if (order.status !== "pending_payment") {
      throw new CheckoutError(409, "This order is not awaiting payment");
    }

    await client.query(
      `INSERT INTO payments (order_id, provider_ref, amount, status) VALUES ($1,$2,$3,$4)`,
      [order.id, `mock_${crypto.randomUUID()}`, order.total, outcome]
    );
    if (outcome === "succeeded") {
      await client.query(`UPDATE orders SET status='paid', paid_at=NOW() WHERE id=$1`, [order.id]);
    }
    await client.query("COMMIT");

    if (outcome === "failed") {
      return res.status(402).json({ success: false, message: "Payment failed. You can try again." });
    }
    return res.status(200).json({ success: true, message: "Payment successful" });
  } catch (error) {
    await client.query("ROLLBACK");
    if (error instanceof CheckoutError) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    console.error("payOrder error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  } finally {
    client.release();
  }
};

/* ---------- POST /api/orders/:orderNumber/cancel ---------- */

export const cancelOrder = async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `SELECT id, status FROM orders WHERE order_number = $1 AND user_id = $2 FOR UPDATE`,
      [req.params.orderNumber, req.user.id]
    );
    const order = rows[0];
    if (!order) throw new CheckoutError(404, "Order not found");
    if (order.status !== "pending_payment") {
      throw new CheckoutError(409, "Only unpaid orders can be cancelled");
    }

    // Give the reserved stock back
    await client.query(
      `UPDATE product_variants v SET stock_quantity = v.stock_quantity + oi.quantity
       FROM order_items oi WHERE oi.order_id = $1 AND oi.variant_id = v.id`,
      [order.id]
    );
    await client.query(`UPDATE orders SET status='cancelled', cancelled_at=NOW() WHERE id=$1`, [order.id]);
    await client.query("COMMIT");
    return res.status(200).json({ success: true, message: "Order cancelled" });
  } catch (error) {
    await client.query("ROLLBACK");
    if (error instanceof CheckoutError) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    console.error("cancelOrder error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  } finally {
    client.release();
  }
};

