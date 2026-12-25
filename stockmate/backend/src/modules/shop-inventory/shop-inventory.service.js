import { prisma } from "../../config/prisma.js";

const milli = (value) => Math.round(Number(value) * 1000);
const qty = (value) => (value / 1000).toFixed(3);

async function getOwnedShop(userId, tx = prisma) {
  const shop = await tx.shop.findUnique({
    where: { ownerId: userId },
    select: { id: true, name: true, isActive: true }
  });
  if (!shop || !shop.isActive) {
    const error = new Error("No active shop is linked to this account.");
    error.statusCode = 404;
    throw error;
  }
  return shop;
}

async function assertShopLocation(shopId, locationId, tx = prisma) {
  const location = await tx.stockLocation.findFirst({
    where: { id: locationId, shopId },
    select: { id: true, name: true }
  });
  if (!location) {
    const error = new Error("Stock location does not belong to your shop.");
    error.statusCode = 403;
    throw error;
  }
  return location;
}

export async function getDashboard(userId) {
  const shop = await getOwnedShop(userId);
  const locations = await prisma.stockLocation.findMany({
    where: { shopId: shop.id }, select: { id: true, name: true }
  });
  const balances = await prisma.stockBalance.findMany({
    where: { location: { shopId: shop.id } },
    include: { product: { select: { id: true, name: true, sku: true, type: true, baseUnit: true } }, location: true }
  });
  const now = new Date();
  const expiryLimit = new Date(now);
  expiryLimit.setDate(expiryLimit.getDate() + 30);
  const batches = await prisma.productBatch.findMany({
    where: { location: { shopId: shop.id }, quantity: { gt: 0 }, expiryDate: { lte: expiryLimit } },
    include: { product: { select: { name: true, baseUnit: true } }, location: { select: { name: true } } },
    orderBy: { expiryDate: "asc" }, take: 8
  });
  const totalUnits = balances.reduce((sum, row) => sum + Number(row.quantity), 0);
  const lowStock = balances.filter((row) => Number(row.quantity) <= 5);
  return {
    shop,
    summary: { productCount: new Set(balances.map((row) => row.productId)).size, totalUnits, locationCount: locations.length, lowStockCount: lowStock.length, expiryAlertCount: batches.length },
    locations,
    lowStock: lowStock.slice(0, 8),
    expiryAlerts: batches
  };
}

export async function listInventory(userId, { locationId, search, type } = {}) {
  const shop = await getOwnedShop(userId);
  if (locationId) await assertShopLocation(shop.id, locationId);
  const where = {
    location: { shopId: shop.id, ...(locationId ? { id: locationId } : {}) },
    product: {
      isActive: true,
      ...(type ? { type } : {}),
      ...(search ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { sku: { contains: search, mode: "insensitive" } }] } : {})
    }
  };
  const [balances, locations, catalogue] = await Promise.all([
    prisma.stockBalance.findMany({ where, include: { product: true, location: true }, orderBy: [{ product: { name: "asc" } }] }),
    prisma.stockLocation.findMany({ where: { shopId: shop.id }, select: { id: true, name: true } }),
    prisma.product.findMany({ where: { isActive: true, ...(type ? { type } : {}), ...(search ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { sku: { contains: search, mode: "insensitive" } }] } : {}) }, select: { id: true, name: true, sku: true, type: true, baseUnit: true }, orderBy: { name: "asc" }, take: 100 })
  ]);
  return { shop, locations, balances, catalogue };
}

export async function adjustStock(userId, input) {
  const amount = milli(input.quantity);
  if (!Number.isFinite(amount) || amount <= 0) {
    const error = new Error("Quantity must be greater than zero and support up to 3 decimal places.");
    error.statusCode = 400;
    throw error;
  }
  if (Math.abs(Number(input.quantity) * 1000 - amount) > 0.00001) {
    const error = new Error("Quantity can have at most 3 decimal places.");
    error.statusCode = 400;
    throw error;
  }
  if (!input.reason?.trim()) {
    const error = new Error("Please provide an adjustment reason.");
    error.statusCode = 400;
    throw error;
  }

  return prisma.$transaction(async (tx) => {
    const shop = await getOwnedShop(userId, tx);
    await assertShopLocation(shop.id, input.locationId, tx);
    const product = await tx.product.findFirst({ where: { id: input.productId, isActive: true } });
    if (!product) {
      const error = new Error("Product was not found in the active catalogue.");
      error.statusCode = 404;
      throw error;
    }

    const balance = await tx.stockBalance.upsert({
      where: { productId_locationId: { productId: product.id, locationId: input.locationId } },
      create: { productId: product.id, locationId: input.locationId, quantity: "0.000" },
      update: {}
    });

    if (input.direction === "IN") {
      if (input.unitCost == null || !Number.isFinite(Number(input.unitCost)) || Number(input.unitCost) < 0) {
        const error = new Error("A valid unit cost is required for incoming stock.");
        error.statusCode = 400;
        throw error;
      }
      await tx.productBatch.create({ data: {
        productId: product.id, locationId: input.locationId,
        batchNumber: input.batchNumber?.trim() || null,
        quantity: qty(amount), unitCost: Number(input.unitCost).toFixed(2),
        storedAt: input.storedAt ? new Date(input.storedAt) : new Date(),
        expiryDate: input.expiryDate ? new Date(input.expiryDate) : null
      } });
      await tx.stockBalance.update({ where: { id: balance.id }, data: { quantity: { increment: qty(amount) } } });
    } else if (input.direction === "OUT") {
      if (milli(balance.quantity) < amount) {
        const error = new Error("Insufficient shop stock. Negative stock is not allowed.");
        error.statusCode = 409;
        throw error;
      }
      const batches = await tx.productBatch.findMany({
        where: { productId: product.id, locationId: input.locationId, quantity: { gt: 0 } },
        orderBy: [{ expiryDate: { sort: "asc", nulls: "last" } }, { storedAt: "asc" }]
      });
      let remaining = amount;
      for (const batch of batches) {
        if (!remaining) break;
        const available = milli(batch.quantity);
        const take = Math.min(available, remaining);
        await tx.productBatch.update({ where: { id: batch.id }, data: { quantity: qty(available - take) } });
        remaining -= take;
      }
      if (remaining > 0) {
        const error = new Error("Batch quantities do not match the stock balance. Reconcile inventory before reducing stock.");
        error.statusCode = 409;
        throw error;
      }
      const changed = await tx.stockBalance.updateMany({
        where: { id: balance.id, quantity: { gte: qty(amount) } },
        data: { quantity: { decrement: qty(amount) } }
      });
      if (changed.count !== 1) {
        const error = new Error("Stock changed during this adjustment. Please refresh and try again.");
        error.statusCode = 409;
        throw error;
      }
    } else {
      const error = new Error("Direction must be IN or OUT.");
      error.statusCode = 400;
      throw error;
    }

    await tx.stockMovement.create({ data: {
      productId: product.id, locationId: input.locationId,
      type: input.direction === "IN" ? "ADJUSTMENT" : (input.reason.toLowerCase().includes("waste") ? "WASTE" : "ADJUSTMENT"),
      quantity: qty(amount), note: input.reason.trim()
    } });
    return tx.stockBalance.findUnique({
      where: { productId_locationId: { productId: product.id, locationId: input.locationId } },
      include: { product: true, location: true }
    });
  }, { isolationLevel: "Serializable" });
}

export async function movementHistory(userId, { productId, locationId, take = 50 } = {}) {
  const shop = await getOwnedShop(userId);
  if (locationId) await assertShopLocation(shop.id, locationId);
  return prisma.stockMovement.findMany({
    where: { location: { shopId: shop.id }, ...(productId ? { productId } : {}), ...(locationId ? { locationId } : {}) },
    include: { product: { select: { name: true, sku: true, baseUnit: true } }, location: { select: { name: true } } },
    orderBy: { createdAt: "desc" }, take: Math.min(Math.max(Number(take) || 50, 1), 100)
  });
}
