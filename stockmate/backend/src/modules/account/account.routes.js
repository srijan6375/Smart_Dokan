import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma as db } from "../../config/prisma.js";
import { authenticate } from "../../middleware/auth.middleware.js";

const r = Router();
r.use(authenticate);
const h = fn => (req, res, next) => fn(req).then(data => res.json({ data })).catch(next);
const fail = (m, s = 400) => { throw Object.assign(new Error(m), { statusCode: s }); };
const shop = id => db.shop.findUnique({ where: { ownerId: id } });
const pick = { name: true, email: true, phone: true };

r.get("/profile", h(req => db.user.findUnique({ where: { id: req.user.selfId }, select: pick })));
r.patch("/profile", h(async req => {
  const i = z.object({ name: z.string().min(2).max(100), phone: z.string().max(20).nullish(), currentPassword: z.string().optional(), newPassword: z.string().min(8).optional() }).parse(req.body);
  const data = { name: i.name, phone: i.phone || null };
  if (i.newPassword) {
    const u = await db.user.findUnique({ where: { id: req.user.selfId } });
    if (!(await bcrypt.compare(i.currentPassword || "", u.passwordHash))) fail("Current password is incorrect");
    data.passwordHash = await bcrypt.hash(i.newPassword, 12);
  }
  return db.user.update({ where: { id: req.user.selfId }, data, select: pick });
}));

// Alerts are computed from live records, so no background job is needed.
r.get("/alerts", h(async ({ user }) => {
  if (user.role === "SHOPKEEPER") {
    const s = await shop(user.id); if (!s) return [];
    const [orders, low] = await Promise.all([db.order.count({ where: { shopId: s.id, status: "PENDING" } }), db.stockBalance.count({ where: { location: { shopId: s.id }, quantity: { lte: 5 } } })]);
    return [orders && { text: `${orders} pending order(s)`, link: "/shop/orders" }, low && { text: `${low} low-stock item(s)`, link: "/shop/inventory" }].filter(Boolean);
  }
  if (user.role === "CUSTOMER") {
    const rows = await db.order.findMany({ where: { customer: { userId: user.id } }, include: { shop: true }, orderBy: { createdAt: "desc" }, take: 5 });
    return rows.map(o => ({ text: `${o.shop.name}: order ${o.status}`, link: "/customer/orders" }));
  }
  if (user.role === "DELIVERY_PERSONNEL") {
    const n = await db.deliveryAssignment.count({ where: { person: { userId: user.id }, status: "ASSIGNED" } });
    return n ? [{ text: `${n} delivery(ies) to pick up`, link: "/delivery/assignments" }] : [];
  }
  return [];
}));

r.get("/search", h(async ({ user, query }) => {
  const q = String(query.q || "").trim().slice(0, 50); if (q.length < 2) return [];
  const name = { contains: q, mode: "insensitive" };
  if (user.role === "CENTRAL_MANAGER") return (await db.user.findMany({ where: { name }, take: 8 })).map(u => ({ text: `${u.name} (${u.role})`, link: "/central/users" }));
  if (user.role === "CUSTOMER") return (await db.shop.findMany({ where: { name, isPublished: true, isActive: true }, take: 8 })).map(s => ({ text: s.name, link: `/store/${s.id}` }));
  if (user.role !== "SHOPKEEPER") return [];
  const s = await shop(user.id); if (!s) return [];
  return (await db.shopProduct.findMany({ where: { shopId: s.id, product: { name } }, include: { product: true }, take: 8 })).map(x => ({ text: x.product.name, link: "/shop/products" }));
}));

r.get("/earnings", h(async ({ user }) => {
  if (user.role !== "DELIVERY_PERSONNEL") fail("Insufficient permissions", 403);
  const p = await db.deliveryPerson.findUnique({ where: { userId: user.id }, include: { assignments: { where: { status: "DELIVERED" }, orderBy: { completedAt: "desc" } } } });
  if (!p) fail("Delivery profile not found", 404);
  const salary = Number(p.baseSalary || 0), rate = Number(p.commission || 0);
  return { salary, rate, count: p.assignments.length, total: salary + rate * p.assignments.length, rows: p.assignments };
}));

r.get("/shop-growth", h(async ({ user }) => {
  if (user.role !== "CENTRAL_MANAGER") fail("Insufficient permissions", 403);
  const rows = await db.shop.findMany({ select: { createdAt: true } });
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const end = new Date(now.getFullYear(), now.getMonth() - 4 + i, 1);
    return { month: new Date(end - 1).toLocaleString("en", { month: "short" }), shops: rows.filter(x => x.createdAt < end).length };
  });
}));
const shopLocations = async user => {
  if (user.role !== "SHOPKEEPER") fail("Insufficient permissions", 403);
  const s = await shop(user.id); if (!s) fail("Shop not found", 404);
  for (const n of ["Counter", "Godown"])
    if (!(await db.stockLocation.findFirst({ where: { shopId: s.id, name: n } }))) await db.stockLocation.create({ data: { shopId: s.id, name: n } });
  return { s, locations: await db.stockLocation.findMany({ where: { shopId: s.id }, include: { balances: { include: { product: true } } }, orderBy: { name: "asc" } }) };
};
r.get("/locations", h(async req => (await shopLocations(req.user)).locations));

r.post("/move", h(async req => {
  const i = z.object({ productId: z.string(), fromId: z.string(), quantity: z.coerce.number().positive() }).parse(req.body);
  const { locations } = await shopLocations(req.user);
  const from = locations.find(l => l.id === i.fromId), to = locations.find(l => l.name === (from?.name === "Godown" ? "Counter" : "Godown"));
  if (!from) fail("Location not found", 404);
  return db.$transaction(async tx => {
    const done = await tx.stockBalance.updateMany({ where: { productId: i.productId, locationId: from.id, quantity: { gte: i.quantity } }, data: { quantity: { decrement: i.quantity } } });
    if (!done.count) fail("Not enough stock to move", 409);
    await tx.stockBalance.upsert({ where: { productId_locationId: { productId: i.productId, locationId: to.id } }, create: { productId: i.productId, locationId: to.id, quantity: i.quantity }, update: { quantity: { increment: i.quantity } } });
    let left = i.quantity;
    const batches = await tx.productBatch.findMany({ where: { productId: i.productId, locationId: from.id, quantity: { gt: 0 } }, orderBy: { expiryDate: "asc" } });
    for (const b of batches) {
      const n = Math.min(left, Number(b.quantity)); if (n <= 0) break; left -= n;
      await tx.productBatch.update({ where: { id: b.id }, data: { quantity: { decrement: n } } });
      const { id, quantity, ...copy } = b;
      await tx.productBatch.create({ data: { ...copy, locationId: to.id, quantity: n } });
    }
    await tx.stockMovement.createMany({ data: [{ productId: i.productId, locationId: from.id, type: "TRANSFER_OUT", quantity: i.quantity }, { productId: i.productId, locationId: to.id, type: "TRANSFER_IN", quantity: i.quantity }] });
    return { moved: i.quantity };
  });
}));

r.get("/customers", h(async ({ user }) => {
  const { s } = await shopLocations(user);
  const orders = await db.order.findMany({ where: { shopId: s.id }, include: { customer: { include: { user: { select: pick } } } } });
  const map = {};
  for (const o of orders) { const c = map[o.customerId] ||= { ...o.customer.user, orders: 0, total: 0 }; c.orders++; c.total += Number(o.total); }
  return Object.values(map);
}));
r.get("/transfer-options", h(async ({ user }) => {
  const { locations } = await shopLocations(user);
  const [central, products] = await Promise.all([db.stockLocation.findMany({ where: { warehouseId: { not: null } }, include: { warehouse: true } }), db.product.findMany({ where: { isActive: true }, select: { id: true, name: true } })]);
  return { sources: central.map(l => ({ id: l.id, name: `${l.warehouse.name}: ${l.name}` })), destinations: locations.map(l => ({ id: l.id, name: l.name })), products };
}));
const owner = async user => {
  if (user.role !== "SHOPKEEPER" || user.staffRole) fail("Only the shop owner can do this", 403);
  return (await shop(user.id)) || fail("Shop not found", 404);
};
const staffFields = { id: true, name: true, email: true, role: true, isActive: true };
r.get("/staff", h(async req => db.user.findMany({ where: { staffShopId: (await owner(req.user)).id }, select: staffFields })));
r.post("/staff", h(async req => {
  const s = await owner(req.user);
  const i = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(8), role: z.enum(["INVENTORY_MANAGER", "SALES_MANAGER"]) }).parse(req.body);
  const { password, ...data } = i;
  return db.user.create({ data: { ...data, staffShopId: s.id, passwordHash: await bcrypt.hash(password, 12) }, select: staffFields });
}));
r.patch("/staff/:id", h(async req => {
  const s = await owner(req.user);
  const done = await db.user.updateMany({ where: { id: req.params.id, staffShopId: s.id }, data: { isActive: Boolean(req.body.isActive) } });
  if (!done.count) fail("Staff not found", 404);
  return done;
}));
r.get("/extras", h(async req => {
  const s = await owner(req.user);
  return { website: await db.shopWebsite.findUnique({ where: { shopId: s.id } }), products: await db.shopProduct.findMany({ where: { shopId: s.id }, include: { product: true } }) };
}));
r.put("/logo", h(async req => {
  const s = await owner(req.user);
  const logoUrl = z.string().url().startsWith("https://").or(z.literal("")).parse(req.body.logoUrl) || null;
  return db.shopWebsite.upsert({ where: { shopId: s.id }, create: { shopId: s.id, logoUrl }, update: { logoUrl } });
}));
r.patch("/featured", h(async req => {
  const s = await owner(req.user);
  return db.shopProduct.updateMany({ where: { shopId: s.id, productId: String(req.body.productId) }, data: { isFeatured: Boolean(req.body.isFeatured) } });
}));
// Dummy gateway: no money moves and no card data is collected.
r.post("/dummy-pay", h(async ({ user, body }) => {
  const done = await db.payment.updateMany({ where: { orderId: String(body.orderId), status: { in: ["PENDING", "FAILED"] }, order: { customer: { userId: user.id }, status: { notIn: ["CANCELLED", "REJECTED"] } } }, data: body.outcome === "success" ? { status: "PAID", paidAt: new Date() } : { status: "FAILED" } });
  if (!done.count) fail("Nothing to pay for this order", 409);
  return { status: body.outcome === "success" ? "PAID" : "FAILED" };
}));
export default r;
