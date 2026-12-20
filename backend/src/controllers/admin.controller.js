import { z } from "zod";
import pool from "../config/db.js";

const fail = (res, name, e) => {
  console.error(name, e);
  return res.status(500).json({ success: false, message: "Internal server error" });
};

const REVENUE = `('paid','processing','shipped','delivered')`;

export const getStats = async (req, res) => {
  try {
    const { rows: [s] } = await pool.query(
      `SELECT COALESCE(SUM(total) FILTER (WHERE status IN ${REVENUE}), 0)::int AS revenue,
              COUNT(*)::int AS orders
       FROM orders`
    );
    const { rows: [c] } = await pool.query(
      `SELECT COUNT(*)::int AS customers FROM users WHERE role = 'customer'`
    );
    const { rows: [l] } = await pool.query(
      `SELECT COUNT(*)::int AS low_stock FROM product_variants WHERE stock_quantity <= 3`
    );
    const { rows: top } = await pool.query(
      `SELECT oi.product_name, SUM(oi.quantity)::int AS sold
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE o.status IN ${REVENUE}
       GROUP BY oi.product_name ORDER BY sold DESC LIMIT 5`
    );
    res.json({ success: true, data: { ...s, ...c, ...l, top_products: top } });
  } catch (e) { fail(res, "getStats", e); }
};

export const listAllOrders = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT o.order_number, o.status, o.total, o.created_at, u.email
       FROM orders o JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC, o.id DESC LIMIT 100`
    );
    res.json({ success: true, data: rows });
  } catch (e) { fail(res, "listAllOrders", e); }
};

// Legal status moves. Anything else is rejected.
const NEXT = { paid: ["processing"], processing: ["shipped"], shipped: ["delivered"] };

export const updateOrderStatus = async (req, res) => {
  try {
    const parsed = z.object({ status: z.string() }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, message: "Invalid status" });
    const next = parsed.data.status;

    const { rows } = await pool.query(
      `SELECT status FROM orders WHERE order_number = $1`, [req.params.orderNumber]
    );
    if (!rows[0]) return res.status(404).json({ success: false, message: "Order not found" });
    const current = rows[0].status;

    if (!NEXT[current]?.includes(next)) {
      return res.status(409).json({ success: false, message: `Can't move from ${current} to ${next}` });
    }

    // "AND status = current" stops two admins racing each other
    const r = await pool.query(
      `UPDATE orders SET status = $1::varchar,
         shipped_at   = CASE WHEN $1::varchar = 'shipped'   THEN NOW() ELSE shipped_at END,
         delivered_at = CASE WHEN $1::varchar = 'delivered' THEN NOW() ELSE delivered_at END
       WHERE order_number = $2 AND status = $3`,
      [next, req.params.orderNumber, current]
    );
    if (r.rowCount === 0) return res.status(409).json({ success: false, message: "Order changed, refresh" });
    res.json({ success: true });
  } catch (e) { fail(res, "updateOrderStatus", e); }
};

export const listAdminProducts = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT p.id, p.name, p.status, p.price, c.name AS category,
              COALESCE(json_agg(json_build_object('id', v.id, 'size', v.size, 'stock', v.stock_quantity)
                       ORDER BY v.id) FILTER (WHERE v.id IS NOT NULL), '[]') AS variants
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN product_variants v ON v.product_id = p.id
       GROUP BY p.id, c.name ORDER BY p.id`
    );
    res.json({ success: true, data: rows });
  } catch (e) { fail(res, "listAdminProducts", e); }
};

export const setProductStatus = async (req, res) => {
  try {
    const parsed = z.object({ status: z.enum(["draft", "active", "discontinued"]) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, message: "Invalid status" });
    const r = await pool.query(`UPDATE products SET status = $1 WHERE id = $2`, [parsed.data.status, req.params.id]);
    if (r.rowCount === 0) return res.status(404).json({ success: false, message: "Product not found" });
    res.json({ success: true });
  } catch (e) { fail(res, "setProductStatus", e); }
};

export const setVariantStock = async (req, res) => {
  try {
    const parsed = z.object({ stock_quantity: z.coerce.number().int().min(0).max(10000) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, message: "Invalid stock" });
    const r = await pool.query(
      `UPDATE product_variants SET stock_quantity = $1 WHERE id = $2`,
      [parsed.data.stock_quantity, req.params.id]
    );
    if (r.rowCount === 0) return res.status(404).json({ success: false, message: "Variant not found" });
    res.json({ success: true });
  } catch (e) { fail(res, "setVariantStock", e); }
};