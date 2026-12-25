import * as service from "./warehouse.service.js";

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const pageArgs = (query) => ({ page: Math.max(1, Number.parseInt(query.page || "1", 10)), limit: Math.min(100, Math.max(1, Number.parseInt(query.limit || "20", 10))) });

export const dashboard = asyncHandler(async (_req, res) => res.json({ success: true, data: await service.getDashboard() }));
export const suppliers = asyncHandler(async (req, res) => res.json({ success: true, data: await service.listSuppliers({ ...pageArgs(req.query), q: req.query.q }) }));
export const addSupplier = asyncHandler(async (req, res) => res.status(201).json({ success: true, data: await service.createSupplier(req.body) }));
export const editSupplier = asyncHandler(async (req, res) => res.json({ success: true, data: await service.updateSupplier(req.params.id, req.body) }));
export const removeSupplier = asyncHandler(async (req, res) => { await service.deleteSupplier(req.params.id); res.json({ success: true, message: "Supplier deleted." }); });
export const products = asyncHandler(async (req, res) => res.json({ success: true, data: await service.listProducts({ ...pageArgs(req.query), q: req.query.q, type: req.query.type }) }));
export const addProduct = asyncHandler(async (req, res) => res.status(201).json({ success: true, data: await service.createProduct(req.body) }));
export const editProduct = asyncHandler(async (req, res) => res.json({ success: true, data: await service.updateProduct(req.params.id, req.body) }));
export const warehouses = asyncHandler(async (_req, res) => res.json({ success: true, data: await service.listWarehouses() }));
export const addWarehouse = asyncHandler(async (req, res) => res.status(201).json({ success: true, data: await service.createWarehouse(req.body) }));
export const addLocation = asyncHandler(async (req, res) => res.status(201).json({ success: true, data: await service.createLocation(req.body) }));
export const purchases = asyncHandler(async (req, res) => res.status(201).json({ success: true, data: await service.createPurchase(req.body, req.user.id) }));
export const adjustStock = asyncHandler(async (req, res) => res.status(201).json({ success: true, data: await service.adjustStock(req.body, req.user.id) }));
export const movements = asyncHandler(async (req, res) => res.json({ success: true, data: await service.listMovements({ ...pageArgs(req.query), productId: req.query.productId, locationId: req.query.locationId }) }));
