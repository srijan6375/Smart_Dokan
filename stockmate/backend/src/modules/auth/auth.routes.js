import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { authenticate } from "../../middleware/auth.middleware.js";

const router = Router();
const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["CUSTOMER", "SHOPKEEPER"]),
  shopName: z.string().min(2).optional()
});

router.post("/register", async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    if (input.role === "SHOPKEEPER" && !input.shopName) {
      return res.status(400).json({ message: "Shop name is required" });
    }
    const exists = await prisma.user.findUnique({ where: { email: input.email } });
    if (exists) return res.status(409).json({ message: "Email already registered" });

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        role: input.role,
        ...(input.role === "SHOPKEEPER" ? {
          shop: { create: { name: input.shopName, stockLocations: { create: [{ name: "Counter" }, { name: "Godown" }] } } }
        } : input.role === "CUSTOMER" ? { customer: { create: {} } } : {})
      },
      select: { id: true, name: true, email: true, role: true }
    });
    res.status(201).json({ user });
  } catch (error) { next(error); }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = z.object({
      email: z.string().email(), password: z.string().min(1)
    }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    const token = jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
      expiresIn: env.jwtExpiresIn
    });
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.staffShopId ? "SHOPKEEPER" : user.role, ...(user.staffShopId && { staffRole: user.role }) }
    });
  } catch (error) { next(error); }
});

router.get("/me", authenticate, (req, res) => res.json({ user: req.user }));
export default router;
