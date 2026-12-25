import { prisma } from "../../config/prisma.js";

const qtyUnits = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || Math.round(n * 1000) !== n * 1000) {
    throw Object.assign(new Error("Quantity must be a positive number with at most 3 decimal places"), { status: 400 });
  }
  return Math.round(n * 1000);
};
const qty = (units) => (units / 1000).toFixed(3);
const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };

async function getShop(userId, tx = prisma) {
  const shop = await tx.shop.findUnique({ where: { ownerId: userId }, include: { stockLocations: true } });
  if (!shop || !shop.isActive) fail("Active shop not found for this account", 404);
  return shop;
}

export async function createRequest(user, body) {
  if (!Array.isArray(body.items) || !body.items.length) fail("At least one transfer item is required");
  const shop = await getShop(user.id);
  const destination = shop.stockLocations.find((x) => x.id === body.destinationLocationId);
  if (!destination) fail("Destination must be a stock location belonging to your shop", 403);
  const warehouses = await prisma.warehouse.findMany({ select: { id: true, locations: { select: { id: true } } } });
  const centralLocationIds = new Set(warehouses.flatMap((w) => w.locations.map((l) => l.id)));
  const sourceLocationId = body.sourceLocationId;
  if (!centralLocationIds.has(sourceLocationId)) fail("Source must be a central warehouse location", 400);
  const normalized = body.items.map((i) => ({ productId: String(i.productId || ""), quantity: qty(qtyUnits(i.quantity)) }));
  if (normalized.some((i) => !i.productId) || new Set(normalized.map((i) => i.productId)).size !== normalized.length) fail("Each product may appear only once in a request");
  const products = await prisma.product.findMany({ where: { id: { in: normalized.map((i) => i.productId) }, isActive: true }, select: { id: true } });
  if (products.length !== normalized.length) fail("One or more products are invalid or inactive");
  return prisma.stockTransfer.create({
    data: { sourceLocationId, destinationLocationId: destination.id, requestedById: user.id, notes: body.notes || null, items: { create: normalized } },
    include: { items: true, sourceLocation: true, destinationLocation: true }
  });
}

export async function listTransfers(user, query = {}) {
  const where = {};
  if (user.role === "SHOPKEEPER") {
    const shop = await getShop(user.id);
    where.destinationLocation = { shopId: shop.id };
  } else if (user.role === "CENTRAL_MANAGER") {
    if (query.status) where.status = query.status;
  } else fail("Not authorized", 403);
  return prisma.stockTransfer.findMany({ where, include: { items: { include: { allocations: true } }, sourceLocation: true, destinationLocation: true }, orderBy: { createdAt: "desc" }, take: 100 });
}

export async function decideRequest(user, transferId, decision, notes) {
  if (user.role !== "CENTRAL_MANAGER") fail("Central Manager access required", 403);
  if (!["APPROVED", "REJECTED"].includes(decision)) fail("Decision must be APPROVED or REJECTED");
  return prisma.$transaction(async (tx) => {
    const transfer = await tx.stockTransfer.findUnique({ where: { id: transferId }, include: { items: true } });
    if (!transfer) fail("Transfer request not found", 404);
    if (transfer.status !== "REQUESTED") fail("Only requested transfers can be approved or rejected", 409);
    return tx.stockTransfer.update({ where: { id: transferId }, data: { status: decision, approvedById: user.id, notes: notes || transfer.notes }, include: { items: true } });
  });
}

export async function dispatchTransfer(user, transferId) {
  if (user.role !== "CENTRAL_MANAGER") fail("Central Manager access required", 403);
  return prisma.$transaction(async (tx) => {
    const transfer = await tx.stockTransfer.findUnique({ where: { id: transferId }, include: { items: true } });
    if (!transfer) fail("Transfer not found", 404);
    if (transfer.status !== "APPROVED") fail("Only approved transfers can be dispatched", 409);
    for (const item of transfer.items) {
      let remaining = qtyUnits(item.quantity);
      const batches = await tx.productBatch.findMany({ where: { productId: item.productId, locationId: transfer.sourceLocationId, quantity: { gt: 0 }, OR: [{ expiryDate: null }, { expiryDate: { gt: new Date() } }] }, orderBy: [{ expiryDate: { sort: "asc", nulls: "last" } }, { storedAt: "asc" }] });
      const available = batches.reduce((sum, b) => sum + qtyUnits(b.quantity), 0);
      if (available < remaining) fail(`Insufficient unexpired stock for product ${item.productId}`, 409);
      for (const batch of batches) {
        if (!remaining) break;
        const take = Math.min(remaining, qtyUnits(batch.quantity));
        await tx.productBatch.update({ where: { id: batch.id }, data: { quantity: { decrement: qty(take) } } });
        await tx.transferAllocation.create({ data: { transferItemId: item.id, batchId: batch.id, quantity: qty(take) } });
        remaining -= take;
      }
      const balance = await tx.stockBalance.findUnique({ where: { productId_locationId: { productId: item.productId, locationId: transfer.sourceLocationId } } });
      if (!balance || qtyUnits(balance.quantity) < qtyUnits(item.quantity)) fail(`Insufficient source balance for product ${item.productId}`, 409);
      await tx.stockBalance.update({ where: { id: balance.id }, data: { quantity: { decrement: item.quantity } } });
      await tx.stockMovement.create({ data: { productId: item.productId, locationId: transfer.sourceLocationId, type: "TRANSFER_OUT", quantity: item.quantity, referenceId: transfer.id, note: "Central warehouse dispatch" } });
    }
    return tx.stockTransfer.update({ where: { id: transfer.id }, data: { status: "DISPATCHED", dispatchedAt: new Date() }, include: { items: { include: { allocations: true } } } });
  }, { isolationLevel: "Serializable" });
}

export async function receiveTransfer(user, transferId, receivedItems) {
  if (user.role !== "SHOPKEEPER") fail("Shopkeeper access required", 403);
  if (!Array.isArray(receivedItems) || !receivedItems.length) fail("Received quantities are required");
  return prisma.$transaction(async (tx) => {
    const shop = await getShop(user.id, tx);
    const transfer = await tx.stockTransfer.findUnique({ where: { id: transferId }, include: { items: { include: { allocations: { include: { batch: true } } } }, destinationLocation: true } });
    if (!transfer) fail("Transfer not found", 404);
    if (transfer.destinationLocation.shopId !== shop.id) fail("This transfer does not belong to your shop", 403);
    if (!["DISPATCHED", "IN_TRANSIT"].includes(transfer.status)) fail("Transfer is not awaiting receipt", 409);
    const receivedMap = new Map(receivedItems.map((x) => [x.transferItemId, qtyUnits(x.receivedQuantity)]));
    if (receivedMap.size !== transfer.items.length || transfer.items.some((i) => !receivedMap.has(i.id))) fail("Provide a received quantity for every transfer item");
    let discrepancy = false;
    for (const item of transfer.items) {
      const received = receivedMap.get(item.id);
      const shipped = item.allocations.reduce((s, a) => s + qtyUnits(a.quantity), 0);
      if (received > shipped) fail("Received quantity cannot exceed dispatched quantity", 400);
      let remaining = received;
      for (const allocation of item.allocations) {
        const sourceBatch = allocation.batch;
        const allocated = qtyUnits(allocation.quantity);
        const put = Math.min(remaining, allocated);
        if (put > 0) {
          const newBatch = await tx.productBatch.create({ data: { productId: item.productId, locationId: transfer.destinationLocationId, batchNumber: sourceBatch.batchNumber, manufacturedDate: sourceBatch.manufacturedDate, quantity: qty(put), unitCost: sourceBatch.unitCost, storedAt: new Date(), expiryDate: sourceBatch.expiryDate } });
          const balance = await tx.stockBalance.upsert({ where: { productId_locationId: { productId: item.productId, locationId: transfer.destinationLocationId } }, create: { productId: item.productId, locationId: transfer.destinationLocationId, quantity: qty(put) }, update: { quantity: { increment: qty(put) } } });
          await tx.stockMovement.create({ data: { productId: item.productId, locationId: transfer.destinationLocationId, type: "TRANSFER_IN", quantity: qty(put), referenceId: transfer.id, note: `Received into shop; batch ${newBatch.batchNumber || newBatch.id}` } });
        }
        remaining -= put;
        await tx.transferAllocation.update({ where: { id: allocation.id }, data: { receivedQuantity: qty(put) } });
      }
      if (received !== shipped) discrepancy = true;
    }
    return tx.stockTransfer.update({ where: { id: transfer.id }, data: { status: discrepancy ? "DISCREPANCY" : "RECEIVED", notes: discrepancy ? `${transfer.notes || ""}\nReceiving discrepancy recorded.`.trim() : transfer.notes }, include: { items: { include: { allocations: true } } } });
  }, { isolationLevel: "Serializable" });
}
