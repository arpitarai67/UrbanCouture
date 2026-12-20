import { REFRESH_TOKEN_DAYS } from "./tokens.js";

const isProd = process.env.NODE_ENV === "production";

export const accessCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: "lax",
  path: "/",
  maxAge: 15 * 60 * 1000,
};

export const refreshCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: "lax",
  path: "/api/auth", // browser sends it ONLY to auth endpoints
  maxAge: REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
};