import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma.js";

const dec = (value) => new Prisma.Decimal(String(value));
const positive = (value, field = "quantity") => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) throw Object.assign(new Error(`${field} must be greater than zero.`), { status: 400 });
  return n;
};
const notFound = (message) => Object.assign(new Error(message), { status: 404 });

export async function listSuppliers({ q, page = 1, limit = 20 }) {
  const where = q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }, { email: { contains: q, mode: "insensitive" } }] } : {};
  const [items, total] = await prisma.$transaction([
    prisma.supplier.findMany({ where, orderBy: { name: "asc" }, skip: (page - 1) * limit, take: limit, include: { _count: { select: { purchases: true } } } }),
    prisma.supplier.count({ where }),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function createSupplier(data) {
  return prisma.supplier.create({ data: { name: data.name.trim(), phone: data.phone || null, email: data.email || null, address: data.address || null } });
}
export async function updateSupplier(id, data) {
  const exists = await prisma.supplier.findUnique({ where: { id } });
  if (!exists) throw notFound("Supplier not found.");
  return prisma.supplier.update({ where: { id }, data: { name: data.name?.trim(), phone: data.phone, email: data.email, address: data.address } });
}
export async function deleteSupplier(id) {
  const supplier = await prisma.supplier.findUnique({ where: { id }, include: { _count: { select: { purchases: true } } } });
  if (!supplier) throw notFound("Supplier not found.");
  if (supplier._count.purchases) throw Object.assign(new Error("Supplier has purchase history and cannot be deleted. Edit or deactivate it instead."), { status: 409 });
  return prisma.supplier.delete({ where: { id } });
}

export async function listProducts({ q, type, page = 1, limit = 20 }) {
  const where = { isActive: true, ...(type ? { type } : {}), ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {}) };
  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({ where, orderBy: { name: "asc" }, skip: (page - 1) * limit, take: limit }),
    prisma.product.count({ where }),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}
export async function createProduct(data) {
  return prisma.product.create({ data: { name: data.name.trim(), sku: data.sku || null, category: data.category || null, type: data.type, baseUnit: data.baseUnit.trim() } });
}
export async function updateProduct(id, data) {
  if (!await prisma.product.findUnique({ where: { id } })) throw notFound("Product not found.");
  return prisma.product.update({ where: { id }, data: { name: data.name?.trim(), sku: data.sku, category: data.category, type: data.type, baseUnit: data.baseUnit?.trim(), isActive: data.isActive } });
}

export async function createWarehouse(data) {
  return prisma.warehouse.create({ data: { name: data.name.trim(), address: data.address || null } });
}
export async function listWarehouses() {
  return prisma.warehouse.findMany({ orderBy: { name: "asc" }, include: { locations: { orderBy: { name: "asc" } } } });
}
export async function createLocation(data) {
  const warehouse = await prisma.warehouse.findUnique({ where: { id: data.warehouseId } });
  if (!warehouse) throw notFound("Warehouse not found.");
  return prisma.stockLocation.create({ data: { name: data.name.trim(), warehouseId: data.warehouseId } });
}

export async function createPurchase(data, actorId) {
  if (!Array.isArray(data.items) || !data.items.length) throw Object.assign(new Error("At least one purchase item is required."), { status: 400 });
  const quantities = data.items.map((item) => positive(item.quantity));
  const costs = data.items.map((item) => {
    const n = Number(item.unitCost);
    if (!Number.isFinite(n) || n < 0) throw Object.assign(new Error("Each unitCost must be zero or greater."), { status: 400 });
    return n;
  });
  const total = data.items.reduce((sum, item, i) => sum + quantities[i] * costs[i], 0);
  return prisma.$transaction(async (tx) => {
    const [supplier, location] = await Promise.all([
      tx.supplier.findUnique({ where: { id: data.supplierId } }),
      tx.stockLocation.findUnique({ where: { id: data.locationId }, include: { warehouse: true } }),
    ]);
    if (!supplier) throw notFound("Supplier not found.");
    if (!location?.warehouseId) throw Object.assign(new Error("Purchase destination must be a central warehouse location."), { status: 400 });

    const purchase = await tx.purchase.create({
      data: {
        supplierId: data.supplierId, invoiceNo: data.invoiceNo.trim(),
        purchasedAt: data.purchasedAt ? new Date(data.purchasedAt) : new Date(),
        total: dec(total),
      },
      include: { supplier: true },
    });

    for (let i = 0; i < data.items.length; i++) {
      const item = data.items[i];
      const product = await tx.product.findUnique({ where: { id: item.productId } });
      if (!product || !product.isActive) throw Object.assign(new Error(`Product ${item.productId} is missing or inactive.`), { status: 400 });
      const batch = await tx.productBatch.create({
        data: { productId: item.productId, locationId: data.locationId, batchNumber: item.batchNumber || null, manufacturedDate: item.manufacturedDate ? new Date(item.manufacturedDate) : null, quantity: dec(quantities[i]), unitCost: dec(costs[i]), storedAt: data.purchasedAt ? new Date(data.purchasedAt) : new Date(), expiryDate: item.expiryDate ? new Date(item.expiryDate) : null },
      });
      await tx.purchaseItem.create({
        data: { purchaseId: purchase.id, productId: item.productId, batchId: batch.id, quantity: dec(quantities[i]), unitCost: dec(costs[i]) },
      });
      await tx.stockBalance.upsert({
        where: { productId_locationId: { productId: item.productId, locationId: data.locationId } },
        create: { productId: item.productId, locationId: data.locationId, quantity: dec(quantities[i]) },
        update: { quantity: { increment: dec(quantities[i]) } },
      });
      await tx.stockMovement.create({ data: { productId: item.productId, locationId: data.locationId, type: "PURCHASE", quantity: dec(quantities[i]), referenceId: purchase.id, note: `Purchase invoice ${data.invoiceNo}` } });
    }
    return tx.purchase.findUnique({ where: { id: purchase.id }, include: { supplier: true, items: { include: { product: true } } } });
  }, { isolationLevel: "Serializable" });
}

export async function adjustStock(data, actorId) {
  const quantity = positive(data.quantity);
  if (!data.reason?.trim()) throw Object.assign(new Error("Adjustment reason is required."), { status: 400 });
  return prisma.$transaction(async (tx) => {
    const location = await tx.stockLocation.findUnique({ where: { id: data.locationId } });
    if (!location?.warehouseId) throw Object.assign(new Error("Only central warehouse stock can be adjusted here."), { status: 400 });
    if (!await tx.product.findUnique({ where: { id: data.productId } })) throw notFound("Product not found.");
    const balance = await tx.stockBalance.findUnique({ where: { productId_locationId: { productId: data.productId, locationId: data.locationId } } });
    const current = Number(balance?.quantity || 0);
    const next = data.direction === "ADD" ? current + quantity : current - quantity;
    if (next < 0) throw Object.assign(new Error("Adjustment would make stock negative."), { status: 409 });
    if (data.direction === "ADD") {
      await tx.stockBalance.upsert({ where: { productId_locationId: { productId: data.productId, locationId: data.locationId } }, create: { productId: data.productId, locationId: data.locationId, quantity: dec(quantity) }, update: { quantity: { increment: dec(quantity) } } });
      await tx.productBatch.create({ data: { productId: data.productId, locationId: data.locationId, batchNumber: data.batchNumber || "ADJUSTMENT", quantity: dec(quantity), unitCost: dec(data.unitCost ?? 0), expiryDate: data.expiryDate ? new Date(data.expiryDate) : null } });
    } else {
      await tx.stockBalance.update({ where: { productId_locationId: { productId: data.productId, locationId: data.locationId } }, data: { quantity: dec(next) } });
      let remaining = quantity;
      const batches = await tx.productBatch.findMany({ where: { productId: data.productId, locationId: data.locationId, quantity: { gt: 0 } }, orderBy: [{ expiryDate: { sort: "asc", nulls: "last" } }, { storedAt: "asc" }] });
      for (const batch of batches) {
        if (remaining <= 0) break;
        const take = Math.min(Number(batch.quantity), remaining);
        await tx.productBatch.update({ where: { id: batch.id }, data: { quantity: { decrement: dec(take) } } });
        remaining -= take;
      }
      if (remaining > 0.0001) throw Object.assign(new Error("Batch quantities do not reconcile with the stock balance. Reconcile batches before adjusting."), { status: 409 });
    }
    return tx.stockMovement.create({ data: { productId: data.productId, locationId: data.locationId, type: "ADJUSTMENT", quantity: dec(data.direction === "ADD" ? quantity : -quantity), note: data.reason.trim() } });
  }, { isolationLevel: "Serializable" });
}

export async function getDashboard() {
  const [warehouses, products, balances, expiring, recentMovements, purchases] = await Promise.all([
    prisma.warehouse.count(),
    prisma.product.count({ where: { isActive: true } }),
    prisma.stockBalance.findMany({ where: { location: { warehouseId: { not: null } } }, include: { product: { include: { batches: { orderBy: { storedAt: "desc" }, take: 1 } } }, location: true } }),
    prisma.productBatch.findMany({ where: { quantity: { gt: 0 }, expiryDate: { not: null, lte: new Date(Date.now() + 30 * 86400000) }, location: { warehouseId: { not: null } } }, include: { product: true, location: true }, orderBy: { expiryDate: "asc" }, take: 20 }),
    prisma.stockMovement.findMany({ where: { location: { warehouseId: { not: null } } }, include: { product: true, location: true }, orderBy: { createdAt: "desc" }, take: 10 }),
    prisma.purchase.findMany({ include: { supplier: true }, orderBy: { purchasedAt: "desc" }, take: 5 }),
  ]);
  const lowStock = balances.filter((b) => Number(b.quantity) <= 5);
  const stockValue = balances.reduce((sum, b) => sum + Number(b.quantity) * Number(b.product.batches?.[0]?.unitCost || 0), 0);
  return { summary: { warehouses, activeProducts: products, stockLines: balances.length, lowStockLines: lowStock.length, expiringBatches: expiring.length, estimatedStockValue: Number(stockValue.toFixed(2)) }, lowStock, expiring, recentMovements, recentPurchases: purchases };
}
export async function listMovements({ page = 1, limit = 20, productId, locationId }) {
  const where = { location: { warehouseId: { not: null } }, ...(productId ? { productId } : {}), ...(locationId ? { locationId } : {}) };
  const [items, total] = await prisma.$transaction([
    prisma.stockMovement.findMany({ where, include: { product: true, location: true }, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit }),
    prisma.stockMovement.count({ where }),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}
