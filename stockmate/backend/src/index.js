import express from "express";
import { createApp } from "./app.js";
import r0 from "./modules/warehouse/warehouse.routes.js";
import r1 from "./modules/stock-transfers/stock-transfer.routes.js";
import r2 from "./modules/shop-inventory/shop-inventory.routes.js";
import r3 from "./modules/recipes/recipe.routes.js";
import r4 from "./modules/business-suite/customer.routes.js";
import r5 from "./modules/business-suite/delivery.routes.js";
import r6 from "./modules/account/account.routes.js";
import r7 from "./modules/business-suite/central.routes.js";
import r8 from "./modules/auth/auth.routes.js";
import r9 from "./modules/business-suite/business.routes.js";
import r10 from "./modules/system/system.routes.js";

export default createApp([
  ["/api/central/warehouse", r0],
  ["/api/stock-transfers", r1],
  ["/api/shop/inventory", r2],
  ["/api/shop/recipes", r3],
  ["/api/customer", r4],
  ["/api/delivery", r5],
  ["/api/account", r6],
  ["/api/central", r7],
  ["/api/auth", r8],
  ["/api/shop", r9],
  ["/api", r10],
]);
