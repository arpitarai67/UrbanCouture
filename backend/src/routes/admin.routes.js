import { Router } from "express";
import * as a from "../controllers/admin.controller.js";

const router = Router();
router.get("/stats", a.getStats);
router.get("/orders", a.listAllOrders);
router.patch("/orders/:orderNumber/status", a.updateOrderStatus);
router.get("/products", a.listAdminProducts);
router.patch("/products/:id/status", a.setProductStatus);
router.patch("/variants/:id/stock", a.setVariantStock);
export default router;