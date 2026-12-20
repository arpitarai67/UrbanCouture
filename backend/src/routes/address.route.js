import { Router } from "express";
import {
  getAddresses, createAddress, updateAddress, setDefaultAddress, deleteAddress,
} from "../controllers/address.controller.js";

const router = Router();

router.get("/", getAddresses);
router.post("/", createAddress);
router.put("/:id", updateAddress);
router.post("/:id/default", setDefaultAddress);
router.delete("/:id", deleteAddress);

export default router;