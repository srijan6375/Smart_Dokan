import { Router } from "express";
import * as controller from "./warehouse.controller.js";
import { authenticate, authorize } from "../../middleware/auth.middleware.js";

const router = Router();
router.use(authenticate, authorize("CENTRAL_MANAGER"));

router.get("/dashboard", controller.dashboard);
router.get("/suppliers", controller.suppliers);
router.post("/suppliers", controller.addSupplier);
router.patch("/suppliers/:id", controller.editSupplier);
router.delete("/suppliers/:id", controller.removeSupplier);
router.get("/products", controller.products);
router.post("/products", controller.addProduct);
router.patch("/products/:id", controller.editProduct);
router.get("/warehouses", controller.warehouses);
router.post("/warehouses", controller.addWarehouse);
router.post("/locations", controller.addLocation);
router.post("/purchases", controller.purchases);
router.post("/stock-adjustments", controller.adjustStock);
router.get("/movements", controller.movements);

export default router;
