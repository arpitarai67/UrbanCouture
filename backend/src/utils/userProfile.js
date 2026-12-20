import pool from "../config/db.js";

export const fetchUser = async (userId) => {
  const { rows } = await pool.query(
    `SELECT id, full_name, email, role,
            (password_hash IS NOT NULL) AS has_password,
            ARRAY(SELECT provider FROM auth_providers WHERE user_id = users.id) AS providers
     FROM users
     WHERE id = $1`,
    [userId]
  );
  return rows[0] ?? null;
};