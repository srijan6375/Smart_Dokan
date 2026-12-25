# Recipe Management

## Purpose
Shopkeepers can define versioned ingredient formulas for prepared products such as tea, coffee, momo and chowmein. A recipe is owned by one shop and is linked to a catalogue product whose `Product.type` is `PREPARED`.

## API
All endpoints require a JWT-authenticated `SHOPKEEPER` account. The shop is resolved from the authenticated user's `Shop.ownerId`; clients cannot submit a shop ID.

- `GET /api/shop/recipes` — list all versions for the signed-in shop, including ingredient details.
- `POST /api/shop/recipes` — create a new version and deactivate the previous active version for that prepared product.
- `PATCH /api/shop/recipes/:id/active` — activate/deactivate a version. Activating one version deactivates other active versions for the same product.
- `POST /api/shop/recipes/:id/consume` — transactionally consume ingredients for a quantity of prepared output. Body: `{ "locationId": "...", "outputQuantity": 2 }`.

Example create body:

```json
{
  "productId": "prepared-product-id",
  "items": [
    { "productId": "tea-leaves-id", "quantity": 0.02 },
    { "productId": "milk-id", "quantity": 0.15 },
    { "productId": "sugar-id", "quantity": 0.01 }
  ]
}
```

Ingredient quantities are the amount required to make one unit of the prepared product and use the ingredient's base unit. Quantities support up to three decimal places.

## Consumption behavior
- Checks the active recipe belongs to the authenticated shop.
- Checks the selected stock location belongs to that shop.
- Multiplies each recipe ingredient quantity by the output quantity.
- Excludes expired batches and allocates consumption FEFO (earliest expiry first, then oldest stored batch).
- Rejects insufficient stock and batch/balance inconsistencies; no negative stock is allowed.
- Decreases ingredient batches and balances and writes `RECIPE_CONSUMPTION` stock movements in one serializable Prisma transaction.
- Returns the recipe version and batch allocation details.

`consumeRecipeInTransaction(tx, ...)` is exported for the POS module to call inside its own checkout transaction. The standalone consume endpoint is useful for controlled integration testing; it is not a substitute for a sale record. POS checkout has not yet been connected to it.

## Schema note
The `Product` ↔ `Recipe` relation was made explicit so Prisma can include the prepared product details. After pulling this update, run the Prisma 7 validation, generate and migration steps in `START_HERE.txt` / README before starting the API. Do not put the database URL back into the Prisma schema datasource; this project keeps it in `prisma.config.ts` for Prisma 7.
