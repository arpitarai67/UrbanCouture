import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import pool from "../config/db.js";
import { issueSession } from "../utils/session.js";
import jwt from "jsonwebtoken";

const isProd = process.env.NODE_ENV === "production";

// A separate secret per purpose, so a link token can never pass as an access token
const linkSecret = () => `${process.env.JWT_ACCESS_SECRET}:google-link`;

const failTo = (res, code, to = "/login") =>
    res.redirect(`${process.env.CLIENT_URL}${to}?error=${code}`);
const needsLink = () =>
            res.redirect(`${process.env.CLIENT_URL}/login?error=account_exists&link=google`);

const txCookie = {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax", // must be lax: Google's redirect back is a cross-site navigation
    path: "/api/auth/google",
};
const TX_MAX_AGE = 10 * 60 * 1000;

// Built per request so .env values are always loaded by then
const getOAuthClient = () =>
    new OAuth2Client({
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        redirectUri: process.env.GOOGLE_REDIRECT_URI,
    });

/* ---------- POST /api/auth/google/link (authenticated) ---------- */

export const googleLinkStart = (req, res) => {
    const token = jwt.sign({ sub: req.user.id }, linkSecret(), { expiresIn: "10m" });
    res.cookie("oauth_link", token, { ...txCookie, maxAge: TX_MAX_AGE });
    return res.status(200).json({ success: true });
};

/* ---------- Step 3: GET /api/auth/google ---------- */

export const googleRedirect = async (req, res) => {
    try {
        const oauth = getOAuthClient();
        // A normal login must never inherit a leftover link intent
        if (req.query.mode !== "link") res.clearCookie("oauth_link", txCookie);

        const state = crypto.randomBytes(32).toString("hex");
        const { codeVerifier, codeChallenge } = await oauth.generateCodeVerifierAsync();

        res.cookie("oauth_state", state, { ...txCookie, maxAge: TX_MAX_AGE });
        res.cookie("oauth_verifier", codeVerifier, { ...txCookie, maxAge: TX_MAX_AGE });

        const url = oauth.generateAuthUrl({
            scope: ["openid", "email", "profile"],
            state,
            code_challenge: codeChallenge,
            code_challenge_method: "S256",
            prompt: "select_account", // always let the user pick the account
        });

        return res.redirect(url);
    } catch (error) {
        console.error("googleRedirect error:", error);
        return failTo(res, "google_failed");
    }
};

/* ---------- Step 4: GET /api/auth/google/callback ---------- */

export const googleCallback = async (req, res) => {
    const { code, state, error } = req.query;
    const savedState = req.cookies.oauth_state;
    const codeVerifier = req.cookies.oauth_verifier;
    const linkToken = req.cookies.oauth_link;

    // One-time use: clear everything no matter how this ends
    res.clearCookie("oauth_state", txCookie);
    res.clearCookie("oauth_verifier", txCookie);
    res.clearCookie("oauth_link", txCookie);

    // Link mode: figure out WHO is linking, from our signed cookie
    let linkUserId = null;
    if (linkToken) {
        try {
            linkUserId = jwt.verify(linkToken, linkSecret()).sub;
        } catch {
            return failTo(res, "link_expired", "/profile");
        }
    }
    const fail = (code) => (linkUserId ? failTo(res, code, "/profile") : failTo(res, code));

    if (error) return fail("google_denied");

    if (!code || !state || !savedState || !codeVerifier || state !== savedState) {
        return fail("google_failed");
    }

    try {
        const oauth = getOAuthClient();
        const { tokens } = await oauth.getToken({ code, codeVerifier });
        const ticket = await oauth.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });
        const profile = ticket.getPayload();

        if (!profile?.email || !profile.email_verified) return fail("google_email_unverified");

        const googleId = profile.sub;
        const email = profile.email.toLowerCase();
        const fullName = (profile.name || email.split("@")[0]).slice(0, 100);

        const linked = await pool.query(
            `SELECT u.id, u.role
       FROM auth_providers ap
       JOIN users u ON u.id = ap.user_id
       WHERE ap.provider = 'google' AND ap.provider_user_id = $1`,
            [googleId]
        );

        /* ----- LINK MODE ----- */
        if (linkUserId) {
            if (linked.rows[0]) {
                // Already linked: to this user (fine) or to someone else (refuse)
                return String(linked.rows[0].id) === String(linkUserId)
                    ? res.redirect(`${process.env.CLIENT_URL}/profile?linked=google`)
                    : failTo(res, "google_already_linked", "/profile");
            }

            await pool.query(
                `INSERT INTO auth_providers (user_id, provider, provider_user_id)
         VALUES ($1, 'google', $2)`,
                [linkUserId, googleId]
            );
            return res.redirect(`${process.env.CLIENT_URL}/profile?linked=google`);
        }

        /* ----- LOGIN / SIGN-UP MODE (unchanged) ----- */
        let user = linked.rows[0];

        if (!user) {
            const existing = await pool.query(`SELECT id FROM users WHERE email = $1`, [email]);
            if (existing.rows.length > 0) return failTo(res, "account_exists");

            const db = await pool.connect();
            try {
                await db.query("BEGIN");
                const created = await db.query(
                    `INSERT INTO users (full_name, email) VALUES ($1, $2) RETURNING id, role`,
                    [fullName, email]
                );
                user = created.rows[0];
                await db.query(
                    `INSERT INTO auth_providers (user_id, provider, provider_user_id)
           VALUES ($1, 'google', $2)`,
                    [user.id, googleId]
                );
                await db.query("COMMIT");
            } catch (err) {
                await db.query("ROLLBACK");
                throw err;
            } finally {
                db.release();
            }
        }

        await issueSession(res, user);
        return res.redirect(process.env.CLIENT_URL);
    } catch (err) {
        // 23505 = unique violation (a race, or this user already has a different Google linked)
        if (existing.rows.length > 0) return needsLink();
        if (err.code === "23505") {
            return linkUserId ? failTo(res, "google_already_linked", "/profile") : needsLink();
        }
        console.error("googleCallback error:", err);
        return fail("google_failed");
    }
};