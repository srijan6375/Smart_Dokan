import { Router } from "express";
import * as controller from "./shop-inventory.controller.js";
import { authenticate, authorize } from "../../middleware/auth.middleware.js";

const router = Router();
router.use(authenticate, authorize("SHOPKEEPER"));
router.get("/dashboard", controller.dashboard);
router.get("/", controller.inventory);
router.post("/adjustments", controller.adjustStock);
router.get("/movements", controller.movements);
export default router;
