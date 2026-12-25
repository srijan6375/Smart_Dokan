import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware.js";
import { prisma } from "../../config/prisma.js";

const router = Router();


router.get("/platform/website", async (req, res, next) => {
  try { const website = await prisma.platformWebsite.findFirst({ include: { slides: { orderBy: { sortOrder: "asc" } } } }); res.json({ website }); } catch (e) { next(e); }
});
router.put("/central/platform/website", authenticate, authorize("CENTRAL_MANAGER"), async (req, res, next) => {
  try {
    const slides = Array.isArray(req.body.slides) ? req.body.slides.slice(0, 8) : [];
    for (const slide of slides) if (slide.imageUrl && !/^https:\/\//i.test(slide.imageUrl)) return res.status(400).json({ message: "Hero slide images must use HTTPS URLs." });
    const website = await prisma.$transaction(async tx => {
      let page = await tx.platformWebsite.findFirst();
      if (!page) page = await tx.platformWebsite.create({ data: { about: req.body.about || null, contact: req.body.contact || null, cards: Array.isArray(req.body.cards) ? req.body.cards.slice(0, 8) : [] } });
      else page = await tx.platformWebsite.update({ where: { id: page.id }, data: { about: req.body.about || null, contact: req.body.contact || null, cards: Array.isArray(req.body.cards) ? req.body.cards.slice(0, 8) : [] } });
      await tx.platformHeroSlide.deleteMany({ where: { websiteId: page.id } });
      if (slides.length) await tx.platformHeroSlide.createMany({ data: slides.filter(x => x.imageUrl).map((x, i) => ({ websiteId: page.id, imageUrl: x.imageUrl, eyebrow: x.eyebrow || null, title: x.title || null, subtitle: x.subtitle || null, sortOrder: i })) });
      return tx.platformWebsite.findUnique({ where: { id: page.id }, include: { slides: { orderBy: { sortOrder: "asc" } } } });
    });
    res.json({ success: true, data: website });
  } catch (e) { next(e); }
});

router.get("/health", (req, res) => res.json({ status: "ok", service: "StockMate API" }));

// Safe placeholder route response: modules are mounted and can be implemented incrementally.
router.get("/shops/public", async (req, res, next) => {
  try {
    const shops = await prisma.shop.findMany({
      where: { isPublished: true, isActive: true },
      select: { id: true, name: true, address: true, phone: true, website: { include: { slides: { orderBy: { sortOrder: "asc" } } } }, productListings: { where: { isListed: true, product: { isActive: true } }, include: { product: { select: { id: true, name: true, sku: true, baseUnit: true } } }, take: 8 } },
      orderBy: { name: "asc" }
    });
    res.json({ shops });
  } catch (e) { next(e); }
});

router.get("/shops/public/:shopId", async (req, res, next) => {
  try {
    const shop = await prisma.shop.findFirst({ where: { id: req.params.shopId, isPublished: true, isActive: true }, select: { id: true, name: true, address: true, phone: true, website: { include: { slides: { orderBy: { sortOrder: "asc" } } } }, productListings: { where: { isListed: true, product: { isActive: true } }, include: { product: { select: { id: true, name: true, sku: true, baseUnit: true, type: true } } }, orderBy: { product: { name: "asc" } } } } });
    if (!shop) return res.status(404).json({ message: "Published shop not found." });
    res.json({ shop });
  } catch (e) { next(e); }
});

router.get("/central/users", authenticate, authorize("CENTRAL_MANAGER"), async (_req, res, next) => {
  try { const users = await prisma.user.findMany({ where: { role: { not: "CENTRAL_MANAGER" } }, select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true, shop: { select: { id: true, name: true, isPublished: true } } }, orderBy: { createdAt: "desc" }, take: 500 }); res.json({ success: true, data: users }); } catch (e) { next(e); }
});
router.patch("/central/users/:id/status", authenticate, authorize("CENTRAL_MANAGER"), async (req, res, next) => {
  try { const user = await prisma.user.findUnique({ where: { id: req.params.id } }); if (!user || user.role === "CENTRAL_MANAGER") return res.status(404).json({ message: "User not found." }); const updated = await prisma.user.update({ where: { id: user.id }, data: { isActive: Boolean(req.body.isActive) }, select: { id: true, name: true, email: true, role: true, isActive: true } }); res.json({ success: true, data: updated }); } catch (e) { next(e); }
});

router.get("/reports/central/overview", authenticate, authorize("CENTRAL_MANAGER"), async (req, res, next) => {
  try {
    const [totalShops, activeSubscriptions, warehouseProducts] = await Promise.all([
      prisma.shop.count(),
      prisma.shopSubscription.count({ where: { status: "ACTIVE" } }),
      prisma.product.count()
    ]);
    res.json({ totalShops, activeSubscriptions, warehouseProducts, warehouseStockValue: null });
  } catch (e) { next(e); }
});

export default router;
