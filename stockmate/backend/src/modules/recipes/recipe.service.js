import { prisma } from "../../config/prisma.js";

const fail = (message, statusCode = 400) => { throw Object.assign(new Error(message), { statusCode }); };
const units = (value, label = "Quantity") => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || Math.abs(n * 1000 - Math.round(n * 1000)) > 1e-7) fail(`${label} must be positive and have at most 3 decimal places.`);
  return Math.round(n * 1000);
};
const decimal = (value) => (value / 1000).toFixed(3);

async function ownedShop(userId, tx = prisma) {
  const shop = await tx.shop.findUnique({ where: { ownerId: userId }, select: { id: true, isActive: true, name: true } });
  if (!shop || !shop.isActive) fail("An active shop is not linked to this account.", 404);
  return shop;
}

function normalizeItems(items) {
  if (!Array.isArray(items) || items.length === 0) fail("Add at least one ingredient to the recipe.");
  const normalized = items.map((item) => ({ productId: String(item.productId || "").trim(), quantity: decimal(units(item.quantity, "Ingredient quantity")) }));
  if (normalized.some((x) => !x.productId)) fail("Every ingredient must have a product.");
  if (new Set(normalized.map((x) => x.productId)).size !== normalized.length) fail("An ingredient can appear only once in a recipe.");
  return normalized;
}

export async function listRecipes(userId) {
  const shop = await ownedShop(userId);
  return prisma.recipe.findMany({
    where: { shopId: shop.id },
    include: { product: { select: { id: true, name: true, sku: true, baseUnit: true, type: true } }, items: { include: { product: { select: { id: true, name: true, sku: true, baseUnit: true, type: true } } } } },
    orderBy: [{ productId: "asc" }, { version: "desc" }]
  });
}

export async function createRecipeVersion(userId, body) {
  const shop = await ownedShop(userId);
  const items = normalizeItems(body.items);
  if (!body.productId) fail("Select the prepared product for this recipe.");
  return prisma.$transaction(async (tx) => {
    const output = await tx.product.findFirst({ where: { id: body.productId, isActive: true } });
    if (!output) fail("Prepared product was not found or is inactive.", 404);
    if (output.type !== "PREPARED") fail("A recipe can only be attached to a PREPARED product.");
    const ingredients = await tx.product.findMany({ where: { id: { in: items.map((x) => x.productId) }, isActive: true }, select: { id: true } });
    if (ingredients.length !== items.length) fail("One or more ingredients are missing or inactive.", 404);
    if (items.some((x) => x.productId === output.id)) fail("A prepared product cannot be its own ingredient.");
    const latest = await tx.recipe.findFirst({ where: { shopId: shop.id, productId: output.id }, orderBy: { version: "desc" }, select: { version: true } });
    await tx.recipe.updateMany({ where: { shopId: shop.id, productId: output.id, isActive: true }, data: { isActive: false } });
    return tx.recipe.create({
      data: { shopId: shop.id, productId: output.id, version: (latest?.version || 0) + 1, isActive: true, items: { create: items } },
      include: { product: true, items: { include: { product: true } } }
    });
  }, { isolationLevel: "Serializable" });
}

export async function setRecipeActive(userId, recipeId, isActive) {
  const shop = await ownedShop(userId);
  if (typeof isActive !== "boolean") fail("isActive must be true or false.");
  return prisma.$transaction(async (tx) => {
    const recipe = await tx.recipe.findFirst({ where: { id: recipeId, shopId: shop.id } });
    if (!recipe) fail("Recipe not found for this shop.", 404);
    if (isActive) await tx.recipe.updateMany({ where: { shopId: shop.id, productId: recipe.productId, isActive: true, NOT: { id: recipe.id } }, data: { isActive: false } });
    return tx.recipe.update({ where: { id: recipe.id }, data: { isActive } });
  }, { isolationLevel: "Serializable" });
}

// Designed to be called inside the future POS transaction as well as by the standalone test endpoint.
export async function consumeRecipeInTransaction(tx, { shopId, recipeId, locationId, outputQuantity, referenceId = null }) {
  const outputUnits = units(outputQuantity, "Sale quantity");
  const recipe = await tx.recipe.findFirst({
    where: { id: recipeId, shopId, isActive: true },
    include: { items: { include: { product: true } }, product: true }
  });
  if (!recipe) fail("Active recipe not found for this shop.", 404);
  const location = await tx.stockLocation.findFirst({ where: { id: locationId, shopId }, select: { id: true, name: true } });
  if (!location) fail("Select a stock location belonging to your shop.", 403);
  const deductions = [];
  for (const ingredient of recipe.items) {
    const required = Math.round(units(ingredient.quantity, "Recipe ingredient quantity") * outputUnits / 1000);
    if (required <= 0) fail(`Calculated ingredient quantity for ${ingredient.product.name} is too small.`);
    const balance = await tx.stockBalance.findUnique({ where: { productId_locationId: { productId: ingredient.productId, locationId } } });
    if (!balance || units(balance.quantity) < required) fail(`Insufficient ${ingredient.product.name}. Required ${decimal(required)} ${ingredient.product.baseUnit}; available ${decimal(balance ? units(balance.quantity) : 0)}.`, 409);
    const batches = await tx.productBatch.findMany({
      where: { productId: ingredient.productId, locationId, quantity: { gt: 0 }, OR: [{ expiryDate: null }, { expiryDate: { gt: new Date() } }] },
      orderBy: [{ expiryDate: { sort: "asc", nulls: "last" } }, { storedAt: "asc" }]
    });
    let remaining = required;
    const batchUsage = [];
    for (const batch of batches) {
      if (!remaining) break;
      const available = units(batch.quantity);
      const take = Math.min(available, remaining);
      if (take) {
        const changed = await tx.productBatch.updateMany({ where: { id: batch.id, quantity: { gte: decimal(take) } }, data: { quantity: { decrement: decimal(take) } } });
        if (changed.count !== 1) fail(`Stock batch changed while consuming ${ingredient.product.name}. Please retry.`, 409);
        batchUsage.push({ batchId: batch.id, quantity: decimal(take) });
        remaining -= take;
      }
    }
    if (remaining > 0) fail(`Available batches do not match the balance for ${ingredient.product.name}. Reconcile stock first.`, 409);
    const balanceChanged = await tx.stockBalance.updateMany({ where: { id: balance.id, quantity: { gte: decimal(required) } }, data: { quantity: { decrement: decimal(required) } } });
    if (balanceChanged.count !== 1) fail(`Stock balance changed while consuming ${ingredient.product.name}. Please retry.`, 409);
    await tx.stockMovement.create({ data: {
      productId: ingredient.productId, locationId, type: "RECIPE_CONSUMPTION", quantity: decimal(required),
      referenceId, note: `Recipe ${recipe.product.name} v${recipe.version}; output quantity ${decimal(outputUnits)}`
    } });
    deductions.push({ productId: ingredient.productId, productName: ingredient.product.name, quantity: decimal(required), unit: ingredient.product.baseUnit, batches: batchUsage });
  }
  return { recipeId: recipe.id, recipeVersion: recipe.version, outputProductId: recipe.productId, outputProductName: recipe.product.name, outputQuantity: decimal(outputUnits), locationId, deductions };
}

export async function consumeRecipe(userId, recipeId, body) {
  return prisma.$transaction(async (tx) => {
    const shop = await ownedShop(userId, tx);
    return consumeRecipeInTransaction(tx, { shopId: shop.id, recipeId, locationId: body.locationId, outputQuantity: body.outputQuantity, referenceId: body.referenceId || null });
  }, { isolationLevel: "Serializable" });
}
