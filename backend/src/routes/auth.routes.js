import { getMe, login, logout, refresh, register } from "../controllers/auth.controller.js";
import { googleRedirect, googleCallback, googleLinkStart } from "../controllers/oauth.controller.js";
import {authenticate} from "../middleware/authenticate.js";
import express from "express";
const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", authenticate, getMe);
router.post("/logout", logout);
router.post("/refresh", refresh);
router.get("/google", googleRedirect);
router.get("/google/callback", googleCallback);
router.post("/google/link", authenticate, googleLinkStart);

export default router
