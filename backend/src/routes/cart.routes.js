import { Router } from "express";
import { getCart, addItem, updateItem, removeItem } from "../controllers/cart.controller.js";

const router = Router();

router.get("/", getCart);
router.post("/items", addItem);
router.patch("/items/:id", updateItem);
router.delete("/items/:id", removeItem);

export default router;