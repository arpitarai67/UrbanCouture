import { Router } from "express";
import {
  updateProfile,
  changePassword,
  disconnectGoogle,
} from "../controllers/account.controller.js";

const router = Router();

router.patch("/profile", updateProfile);
router.post("/password", changePassword);
router.delete("/providers/google", disconnectGoogle);

export default router;