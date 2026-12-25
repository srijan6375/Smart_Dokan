# Shop Inventory module

## Delivered in this development increment

- Shopkeeper-only inventory API under `/api/shop/inventory`.
- Shop ownership is derived from the authenticated user's `Shop.ownerId`; the browser cannot choose another shop.
- Inventory balances are grouped by the shop's stock locations.
- Search and optional location filtering.
- Incoming adjustments create a `ProductBatch`, increase `StockBalance`, and write a `StockMovement` in one Prisma transaction.
- Outgoing adjustments consume available batches in FEFO order (earliest expiry first; batches without expiry are last), decrease the balance, and write a movement in one transaction.
- Negative stock is rejected. A discrepancy between batch totals and balance is rejected rather than silently hidden.
- Dashboard includes location count, distinct products, units, low-stock count, and near-expiry/expired batches.
- Movement history is shop-scoped.

## Endpoints

All endpoints require `Authorization: Bearer <JWT>` and `SHOPKEEPER` role.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/shop/inventory/dashboard` | Shop inventory summary and alerts |
| GET | `/api/shop/inventory` | Balances, locations and product catalogue; optional `search`, `locationId`, `type` |
| POST | `/api/shop/inventory/adjustments` | Record incoming or outgoing stock |
| GET | `/api/shop/inventory/movements` | Shop-scoped movement history |

### Adjustment request

Incoming stock:

```json
{
  "productId": "PRODUCT_ID",
  "locationId": "SHOP_LOCATION_ID",
  "direction": "IN",
  "quantity": 12.5,
  "unitCost": 18.25,
  "batchNumber": "BATCH-001",
  "storedAt": "2026-12-21",
  "expiryDate": "2027-01-20",
  "reason": "Supplier delivery invoice INV-100"
}
```

Outgoing stock:

```json
{
  "productId": "PRODUCT_ID",
  "locationId": "SHOP_LOCATION_ID",
  "direction": "OUT",
  "quantity": 2,
  "reason": "Wastage - damaged packaging"
}
```

Quantity supports up to three decimal places. Incoming adjustments require a non-negative unit cost. Outgoing adjustments require sufficient balance and sufficient batch quantities.

## Important schema limitations / next work

The current Prisma schema has a global `Product` catalogue and shop stock locations, but does not yet model shop-specific sale prices, product visibility, a minimum-stock threshold, or supplier invoice payments for shop purchases. This increment deliberately does not invent those columns. Those features should be added with a planned schema migration before implementing shop purchasing, marketplace listing, or per-shop price management.

The existing `Shopkeeper` role is the only shop-level role in the supplied schema. Separate inventory-manager and sales-manager staff accounts require a future `ShopMembership` / permission model. For now the shop owner controls this module.

The frontend inventory screen now calls these endpoints and provides stock adjustment UI. It requires at least one shop-owned `StockLocation` and an active catalogue `Product` before adjustments can be made.
