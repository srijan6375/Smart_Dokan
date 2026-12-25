import * as service from "./shop-inventory.service.js";

const handle = (fn) => async (req, res, next) => {
  try { res.json({ success: true, data: await fn(req) }); }
  catch (error) { next(error); }
};

export const dashboard = handle((req) => service.getDashboard(req.user.id));
export const inventory = handle((req) => service.listInventory(req.user.id, {
  locationId: req.query.locationId,
  search: req.query.search?.trim(),
  type: req.query.type
}));
export const adjustStock = handle((req) => service.adjustStock(req.user.id, req.body));
export const movements = handle((req) => service.movementHistory(req.user.id, req.query));
