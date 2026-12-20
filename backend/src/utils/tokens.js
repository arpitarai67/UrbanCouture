import crypto from "crypto";

export const REFRESH_TOKEN_DAYS = 7;

// Random, unguessable string that gets sent to the browser
export const generateRefreshToken = () => crypto.randomBytes(64).toString("hex");

// What we store in the DB (never the raw token)
export const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

// One family per fresh login; rotated tokens will reuse it
export const generateFamilyId = () => crypto.randomUUID();

// When a newly issued refresh token should expire
export const refreshExpiryDate = () =>
  new Date(Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);