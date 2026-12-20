import bcrypt from "bcrypt";
import pool from "../config/db.js";
import { fetchUser } from "../utils/userProfile.js";
import { issueSession } from "../utils/session.js";
import { updateProfileSchema, changePasswordSchema } from "../validators/account.validator.js";

const fieldError = (res, field, message) =>
  res.status(400).json({
    success: false,
    message: "Validation failed",
    errors: [{ path: [field], message }],
  });

/* ---------- PATCH /api/account/profile ---------- */

export const updateProfile = async (req, res) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.issues,
      });
    }

    await pool.query(`UPDATE users SET full_name = $1 WHERE id = $2`, [
      parsed.data.full_name,
      req.user.id,
    ]);

    return res.status(200).json({ success: true, user: await fetchUser(req.user.id) });
  } catch (error) {
    console.error("updateProfile error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/* ---------- POST /api/account/password (change OR set) ---------- */

export const changePassword = async (req, res) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.issues,
      });
    }
    const { current_password, new_password } = parsed.data;

    const { rows } = await pool.query(
      `SELECT password_hash, role FROM users WHERE id = $1`,
      [req.user.id]
    );
    const row = rows[0];
    if (!row) return res.status(404).json({ success: false, message: "User not found" });

    // Accounts that already have a password must prove they know it
    if (row.password_hash) {
      if (!current_password) {
        return fieldError(res, "current_password", "Enter your current password");
      }
      if (!(await bcrypt.compare(current_password, row.password_hash))) {
        return fieldError(res, "current_password", "Current password is incorrect");
      }
      if (await bcrypt.compare(new_password, row.password_hash)) {
        return fieldError(res, "new_password", "Choose a different password");
      }
    }

    const newHash = await bcrypt.hash(new_password, 12);

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(`UPDATE users SET password_hash = $1 WHERE id = $2`, [
        newHash,
        req.user.id,
      ]);
      // Sign out every session, including stolen ones
      await client.query(
        `UPDATE refresh_tokens SET revoked_at = NOW()
         WHERE user_id = $1 AND revoked_at IS NULL`,
        [req.user.id]
      );
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }

    // Keep THIS device logged in with a brand-new session
    await issueSession(res, { id: req.user.id, role: row.role });

    return res.status(200).json({ success: true, user: await fetchUser(req.user.id) });
  } catch (error) {
    console.error("changePassword error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/* ---------- DELETE /api/account/providers/google ---------- */

export const disconnectGoogle = async (req, res) => {
  try {
    const { rows } = await pool.query(`SELECT password_hash FROM users WHERE id = $1`, [
      req.user.id,
    ]);

    // Lockout guard: Google is their only way in
    if (!rows[0]?.password_hash) {
      return res.status(409).json({
        success: false,
        message: "Set a password before disconnecting Google, or you'd be locked out.",
      });
    }

    await pool.query(
      `DELETE FROM auth_providers WHERE user_id = $1 AND provider = 'google'`,
      [req.user.id]
    );

    return res.status(200).json({ success: true, user: await fetchUser(req.user.id) });
  } catch (error) {
    console.error("disconnectGoogle error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};