import { Router } from "express";
import { cancelOrder, checkout, getOrder, payOrder } from "../controllers/order.controller.js";

const router = Router();

router.post("/checkout", checkout);
router.get("/:orderNumber", getOrder);
router.post("/:orderNumber/pay", payOrder);
router.post("/:orderNumber/cancel", cancelOrder);

export default router;
