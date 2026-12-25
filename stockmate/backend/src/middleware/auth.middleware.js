import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";

// Deny by default: each staff role lists what it may call.
const STAFF = {
  INVENTORY_MANAGER: (m, p) => /^\/api\/(shop\/(inventory|recipes|catalogue)|stock-transfers|account\/(locations|move|transfer-options))/.test(p),
  SALES_MANAGER: (m, p) => /^\/api\/(shop\/(pos|sales|orders|payments(?!\/settings))|account\/customers)/.test(p) || (m === "GET" && /^\/api\/shop\/catalogue/.test(p))
};
export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: "Authentication required" });

    const payload = jwt.verify(token, env.jwtSecret);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, role: true, isActive: true, staffShopId: true }
    });
    if (!user || !user.isActive) return res.status(401).json({ message: "Account unavailable" });
    req.user = { ...user, selfId: user.id };
    if (STAFF[user.role]) {
      const shop = user.staffShopId && await prisma.shop.findFirst({ where: { id: user.staffShopId, isActive: true, owner: { isActive: true } } });
      if (!shop) return res.status(401).json({ message: "Account unavailable" });
      const path = req.baseUrl + req.path;
      if (!/^\/api\/(auth\/me|account\/(profile|alerts|search))/.test(path) && !STAFF[user.role](req.method, path)) return res.status(403).json({ message: "Insufficient permissions" });
      // Staff act on their employer's shop. selfId stays their own account.
      req.user = { ...req.user, id: shop.ownerId, role: "SHOPKEEPER", staffRole: user.role };
    }
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    next();
  };
}
