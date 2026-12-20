import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import {
  generateRefreshToken,
  hashToken,
  generateFamilyId,
  refreshExpiryDate,
} from "./tokens.js";
import { accessCookieOptions, refreshCookieOptions } from "./cookies.js";

// Creates a fresh login session: access JWT + stored refresh token, both as cookies
export const issueSession = async (res, user) => {
  const accessToken = jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: "15m" }
  );

  const refreshToken = generateRefreshToken();

  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [user.id, hashToken(refreshToken), generateFamilyId(), refreshExpiryDate()]
  );

  res.cookie("accessToken", accessToken, accessCookieOptions);
  res.cookie("refreshToken", refreshToken, refreshCookieOptions);
};