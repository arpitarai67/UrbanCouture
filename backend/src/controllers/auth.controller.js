import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import pool from '../config/db.js';
import { loginSchema, registerSchema } from '../validators/auth.validator.js';
import { generateRefreshToken, hashToken, refreshExpiryDate } from '../utils/tokens.js';
import { accessCookieOptions, refreshCookieOptions } from '../utils/cookies.js';
import { issueSession } from '../utils/session.js';
import { fetchUser } from '../utils/userProfile.js';

export const register = async (req, res) => {
  try {
    const result = registerSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: result.error.issues,
      });
    }

    const { full_name, email, password } = result.data;

    // Step 2: Check if email already exists
    const existingUser = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    // Step 3: Hash password using bcrypt
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Step 4: Insert user into PostgreSQL

    await pool.query(
      `INSERT INTO users (full_name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, full_name, email, role, created_at`,
      [full_name, email, hashedPassword]
    );

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
    });


  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};



export const login = async (req, res) => {
  try {
    // Step 1: Validate request using Zod
    const result = loginSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: result.error.issues,
      });
    }

    const { email, password } = result.data;

    // Step 2: Find user by email
    const userResult = await pool.query(
      `SELECT id, full_name, email, password_hash, role
       FROM users
       WHERE email = $1`,
      [email]
    );

    const user = userResult.rows[0];

    // Step 3: Check whether user exists
    if (!user || !user.password_hash) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Step 4: Compare passwords
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Step 5: Create the session (access token, refresh token, cookies)
    await issueSession(res, user);

    // Step 8: Return user info (no tokens in the body)
    return res.status(200).json({
      success: true,
      message: "Logged in successfully",
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await fetchUser(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    return res.status(200).json({ success: true, user });
  } catch (error) {
    console.error("getMe error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const clearAuthCookies = (res) => {
  res.clearCookie("accessToken", { ...accessCookieOptions, maxAge: undefined });
  res.clearCookie("refreshToken", { ...refreshCookieOptions, maxAge: undefined });
};

export const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
      await pool.query(
        `UPDATE refresh_tokens
         SET revoked_at = NOW()
         WHERE token_hash = $1 AND revoked_at IS NULL`,
        [hashToken(refreshToken)]
      );
    }
  } catch (error) {
    // Don't block logout if the DB call fails; still clear the cookies
    console.error("Logout error:", error);
  }

  clearAuthCookies(res);

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

export const refresh = async (req, res) => {
  const incomingToken = req.cookies.refreshToken;

  if (!incomingToken) {
    return res.status(401).json({ success: false, message: "No refresh token" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Look up by hash. FOR UPDATE locks the row so two simultaneous
    //    refreshes with the same token can't both succeed.
    const { rows } = await client.query(
      `SELECT id, user_id, family_id, expires_at, revoked_at
       FROM refresh_tokens
       WHERE token_hash = $1
       FOR UPDATE`,
      [hashToken(incomingToken)]
    );

    const stored = rows[0];

    // 2. Unknown token
    if (!stored) {
      await client.query("ROLLBACK");
      clearAuthCookies(res);
      return res.status(401).json({ success: false, message: "Invalid refresh token" });
    }

    // 3. Reuse detected: revoke the whole family
    if (stored.revoked_at) {
      await client.query(
        `UPDATE refresh_tokens
         SET revoked_at = NOW()
         WHERE family_id = $1 AND revoked_at IS NULL`,
        [stored.family_id]
      );
      await client.query("COMMIT");
      clearAuthCookies(res);
      return res.status(401).json({ success: false, message: "Session expired. Please log in again." });
    }

    // 4. Expired
    if (new Date(stored.expires_at) < new Date()) {
      await client.query("ROLLBACK");
      clearAuthCookies(res);
      return res.status(401).json({ success: false, message: "Session expired. Please log in again." });
    }

    // 5. Fetch the user's CURRENT role (this is where role changes take effect)
    const userResult = await client.query(
      `SELECT id, role FROM users WHERE id = $1`,
      [stored.user_id]
    );
    const user = userResult.rows[0];

    if (!user) {
      await client.query("ROLLBACK");
      clearAuthCookies(res);
      return res.status(401).json({ success: false, message: "User no longer exists" });
    }

    // 6. Rotate: revoke the old token, insert a new one in the same family
    await client.query(
      `UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1`,
      [stored.id]
    );

    const newRefreshToken = generateRefreshToken();

    await client.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at)
       VALUES ($1, $2, $3, $4)`,
      [user.id, hashToken(newRefreshToken), stored.family_id, refreshExpiryDate()]
    );

    await client.query("COMMIT");

    // 7. New access token + both cookies
    const accessToken = jwt.sign(
      { sub: user.id, role: user.role },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: "15m" }
    );

    res.cookie("accessToken", accessToken, accessCookieOptions);
    res.cookie("refreshToken", newRefreshToken, refreshCookieOptions);

    return res.status(200).json({ success: true, message: "Token refreshed" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Refresh error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  } finally {
    client.release();
  }
};


