import pool from "../config/db.js";
import { addressSchema, addressIdSchema } from "../validators/address.validator.js";

const MAX_ADDRESSES = 10;

const COLUMNS = `id, full_name, phone, line1, line2, city, state, postal_code, country, is_default`;

const listFor = async (db, userId) => {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM addresses WHERE user_id = $1
     ORDER BY is_default DESC, created_at DESC, id DESC`,
    [userId]
  );
  return rows;
};

const invalid = (res, issues) =>
  res.status(400).json({ success: false, message: "Validation failed", errors: issues });

// Runs fn inside a transaction. Locking the user row serializes one user's
// address changes, so two tabs can't create two defaults or exceed the limit.
const withUserLock = async (userId, fn) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`SELECT id FROM users WHERE id = $1 FOR UPDATE`, [userId]);
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

/* ---------- GET /api/addresses ---------- */

export const getAddresses = async (req, res) => {
  try {
    return res.status(200).json({ success: true, data: await listFor(pool, req.user.id) });
  } catch (error) {
    console.error("getAddresses error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/* ---------- POST /api/addresses ---------- */

export const createAddress = async (req, res) => {
  try {
    const parsed = addressSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error.issues);
    const a = parsed.data;
    const userId = req.user.id;

    const outcome = await withUserLock(userId, async (db) => {
      const { rows } = await db.query(
        `SELECT COUNT(*)::int AS n FROM addresses WHERE user_id = $1`,
        [userId]
      );
      if (rows[0].n >= MAX_ADDRESSES) return { full: true };

      const makeDefault = a.is_default === true || rows[0].n === 0;
      if (makeDefault) {
        // Unset the old default BEFORE inserting, or the partial unique index rejects it
        await db.query(
          `UPDATE addresses SET is_default = FALSE WHERE user_id = $1 AND is_default`,
          [userId]
        );
      }

      await db.query(
        `INSERT INTO addresses
           (user_id, full_name, phone, line1, line2, city, state, postal_code, is_default)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [userId, a.full_name, a.phone, a.line1, a.line2, a.city, a.state, a.postal_code, makeDefault]
      );
      return { full: false };
    });

    if (outcome.full) {
      return res.status(409).json({
        success: false,
        message: `You can save up to ${MAX_ADDRESSES} addresses`,
      });
    }

    return res.status(201).json({ success: true, data: await listFor(pool, userId) });
  } catch (error) {
    console.error("createAddress error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/* ---------- PUT /api/addresses/:id ---------- */

export const updateAddress = async (req, res) => {
  try {
    const id = addressIdSchema.safeParse(req.params.id);
    const body = addressSchema.safeParse(req.body);
    if (!id.success || !body.success) {
      return invalid(res, (body.success ? id.error : body.error).issues);
    }
    const a = body.data;

    // user_id in the WHERE: you can only edit your own addresses
    const result = await pool.query(
      `UPDATE addresses
       SET full_name=$1, phone=$2, line1=$3, line2=$4, city=$5, state=$6, postal_code=$7
       WHERE id=$8 AND user_id=$9`,
      [a.full_name, a.phone, a.line1, a.line2, a.city, a.state, a.postal_code, id.data, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }
    return res.status(200).json({ success: true, data: await listFor(pool, req.user.id) });
  } catch (error) {
    console.error("updateAddress error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/* ---------- POST /api/addresses/:id/default ---------- */

export const setDefaultAddress = async (req, res) => {
  try {
    const id = addressIdSchema.safeParse(req.params.id);
    if (!id.success) return invalid(res, id.error.issues);
    const userId = req.user.id;

    const found = await withUserLock(userId, async (db) => {
      const { rowCount } = await db.query(
        `SELECT 1 FROM addresses WHERE id = $1 AND user_id = $2`,
        [id.data, userId]
      );
      if (rowCount === 0) return false;

      await db.query(
        `UPDATE addresses SET is_default = FALSE WHERE user_id = $1 AND is_default`,
        [userId]
      );
      await db.query(`UPDATE addresses SET is_default = TRUE WHERE id = $1`, [id.data]);
      return true;
    });

    if (!found) return res.status(404).json({ success: false, message: "Address not found" });
    return res.status(200).json({ success: true, data: await listFor(pool, userId) });
  } catch (error) {
    console.error("setDefaultAddress error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/* ---------- DELETE /api/addresses/:id ---------- */

export const deleteAddress = async (req, res) => {
  try {
    const id = addressIdSchema.safeParse(req.params.id);
    if (!id.success) return invalid(res, id.error.issues);
    const userId = req.user.id;

    const found = await withUserLock(userId, async (db) => {
      const { rows } = await db.query(
        `DELETE FROM addresses WHERE id = $1 AND user_id = $2 RETURNING is_default`,
        [id.data, userId]
      );
      if (rows.length === 0) return false;

      // If the default was removed, promote the newest remaining address
      if (rows[0].is_default) {
        await db.query(
          `UPDATE addresses SET is_default = TRUE
           WHERE id = (SELECT id FROM addresses WHERE user_id = $1
                       ORDER BY created_at DESC, id DESC LIMIT 1)`,
          [userId]
        );
      }
      return true;
    });

    if (!found) return res.status(404).json({ success: false, message: "Address not found" });
    return res.status(200).json({ success: true, data: await listFor(pool, userId) });
  } catch (error) {
    console.error("deleteAddress error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};