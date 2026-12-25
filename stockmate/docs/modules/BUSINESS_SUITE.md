# SmartDokan business suite — POS, marketplace, payments, delivery, subscriptions and reports

This increment adds the six previously pending business workflows to the existing modular monolith. It uses the current Prisma 7 schema and adds a `ShopProduct` model so selling prices, GST rates and delivery rules are owned by each shop rather than being trusted from a browser request.

## 1. POS billing and GST totals

Shopkeeper routes (JWT + `SHOPKEEPER` role):

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/shop/catalogue` | Current shop's sale listings |
| POST | `/api/shop/catalogue` | Create/update the shop's sale price, GST rate and delivery rule |
| POST | `/api/shop/pos` | Create a sale, deduct stock and record POS payment atomically |
| GET | `/api/shop/sales` | Recent shop invoices |

Example POS body:

```json
{
  "items": [{ "productId": "PRODUCT_ID", "quantity": "2.000" }],
  "paymentMethod": "CASH",
  "discount": "5.00"
}
```

The server derives the shop from the authenticated user and reads sale price/GST from that shop's `ShopProduct` record. Standard products deduct shop stock FEFO from eligible batches. `PREPARED` products call the recipe consumption service inside the same serializable transaction. A missing recipe, insufficient stock or failed batch deduction rolls back the whole bill. Sale, sale items, payment and stock movements are created together. The UI displays a printable invoice summary.

The tax implementation currently calculates a percentage GST amount from `ShopProduct.taxRate`. It is a development tax total, **not yet a legally complete Indian GST invoice**: GSTIN, HSN/SAC, place-of-supply, CGST/SGST versus IGST split, tax rounding rules and a PDF invoice template still need to be configured and reviewed by an accountant. Cash/UPI/card POS payments are recorded as shop-confirmed payments; no payment gateway is connected.

## 2. Customer marketplace and split orders

Customer routes:

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/customer/shops` | Public | Published shops and listed products |
| GET | `/api/customer/shops/:shopId/products` | Public | One shop's sale catalogue |
| POST | `/api/customer/orders` | Customer | Split cart into separate shop orders |
| GET | `/api/customer/orders` | Customer | Customer order history |

Example:

```json
{
  "paymentMethod": "COD",
  "deliveryAddress": "House 10, Main Road, Town, PIN",
  "items": [
    { "shopId": "SHOP_A", "productId": "PRODUCT_A", "quantity": "2" },
    { "shopId": "SHOP_B", "productId": "PRODUCT_B", "quantity": "1" }
  ]
}
```

The service groups items by shop and creates one order and one payment row per shop in a single transaction. Each shop has its own subtotal, GST total, delivery fee, total and payment record. No customer payment is sent to the Central Manager. Shops must be published before they appear in the public marketplace. Customer registration now creates the required `Customer` profile automatically.

Orders start as `PENDING`. When the Shopkeeper accepts an order, the service deducts stock (and recipe ingredients for prepared items) atomically. Delivery address is required if that shop has delivery enabled. Product availability is rechecked on acceptance; a full reservation/expiry policy for pending carts is still required for production.

## 3. Shop-owned payment settings and records

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/shop/payments/settings` | Read this shop's accepted methods |
| PUT | `/api/shop/payments/settings` | Save COD/cash/UPI/online flags and UPI VPA |
| GET | `/api/shop/payments` | List this shop's customer payment records |
| PATCH | `/api/shop/payments/:orderId` | Shopkeeper manually records paid/failed/refunded status |

The `Payment` rows are shop-scoped by `shopId`; subscription money is stored separately in `SubscriptionPayment`. UPI VPA is configuration only. Online gateway checkout, signed webhook verification, refunds and provider reconciliation are not implemented. The manual `Mark paid` action must only be used after the shop actually receives the money.

## 4. Optional delivery management

Shopkeeper routes:

- `GET|PUT /api/shop/delivery/settings` — enable delivery, set default fee and free-delivery threshold.
- `GET|POST /api/shop/delivery/people` — list or create a delivery login and assign salary/commission mode.
- `GET|POST /api/shop/delivery/assignments` — list or assign a ready order to one of the shop's own delivery people.

Delivery personnel routes:

- `GET /api/delivery/assignments`
- `PATCH /api/delivery/assignments/:id` with `PICKED_UP`, `DELIVERED` or `FAILED`.

`ShopProduct.deliveryFree` and `ShopProduct.deliveryFee` support free or charged delivery per product. If no product-specific fee is set, the shop default fee is used. A configured free-above threshold makes the order's delivery free. Delivery people are created as `DELIVERY_PERSONNEL` users by the Shopkeeper and are assigned only to that shop.

Salary/commission settings are stored, but a payroll/commission accrual ledger, payouts, delivery zones, GPS tracking, proof-of-delivery and customer notifications remain future work.

## 5. Central Manager subscription management

Central Manager routes:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/central/shops` | Shop list for subscription assignment |
| GET | `/api/central/plans` | Subscription plans |
| POST | `/api/central/plans` | Create/update a plan |
| GET | `/api/central/subscriptions` | All shop subscriptions |
| POST | `/api/central/subscriptions` | Assign a plan to a shop |
| PATCH | `/api/central/subscriptions/:id` | Activate/suspend/expire/cancel |
| POST | `/api/central/subscriptions/:id/payments` | Record subscription payment |

A recorded paid subscription payment activates the subscription and calculates the end date from its monthly, quarterly or yearly interval. This is a manual record, not a live collection gateway. Subscription expiry/suspension is not yet enforced as an access entitlement across every shop API; add a shared subscription guard before production deployment.

## 6. Reports

- `GET /api/shop/reports` — shop sales count/revenue, estimated COGS/gross profit, order/purchase counts, stock units, balances and movements.
- `GET|PUT /api/shop/website` — update About/Contact text and publish/unpublish the shop in the marketplace.
- `GET /api/central/reports` — shop/user counts, POS sales/revenue, customer order count, stock units and subscription status counts.

Shop reports accept optional `from` and `to` query parameters and include low-stock and expiring-batch counts. Central reports include purchase count and purchase spend. Shop-specific purchase reporting still needs a shop-scoped purchase ledger because the current Purchase model represents central supplier purchases. Profit is estimated from the cost snapshot captured at POS. Historical data quality depends on correct batch unit costs and active recipe definitions. Report export, GST return summaries, cash reconciliation and full audit reporting remain future work.

## Database changes

This increment adds:

- `ShopProduct` with unique `(shopId, productId)`, sale price, GST rate, listing flag, delivery-free flag and optional delivery fee.
- `Order.tax` to retain the calculated GST total.
- Product ↔ OrderItem relation for readable order history.
- User ↔ Customer relation so customer registration provisions a customer profile.
- Shop ↔ DeliveryPerson relation for tenant isolation.
- `Order.deliveryAddress` and `Order.deliveryInstructions`.

Run the Prisma 7 schema commands from `backend` before starting the app:

```powershell
npx prisma format
npx prisma validate
npx prisma migrate dev --name business_suite_modules
npx prisma generate
```

For a fresh database, the normal initial migration should include the complete current schema. For an existing database, review the generated SQL before applying it and back up first.

## Known integration limits

- No real payment gateway credentials or webhook verification are present.
- GST totals need India-specific statutory invoice fields and tax split review.
- No PDF/email invoice delivery yet; browser print is available.
- Pending marketplace orders do not reserve inventory until acceptance.
- Subscription entitlements are not enforced on every shop route yet.
- Delivery compensation values are configured but not paid out by the app.
- No full automated tests, Prisma validation, DB migration, frontend production build or cross-tenant security suite has been run in this environment.
