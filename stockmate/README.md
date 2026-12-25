# StockMate — Integrated Development Package

StockMate is a multi-shop inventory, point-of-sale and ordering platform for small grocery, tea and fast-food businesses. This repository consolidates the project decisions and the latest Prisma 7 source shared in the previous conversations.

> **Honest delivery status:** this is a cumulative development implementation, not a production-certified finished SaaS. The six business workflows now have initial APIs and UI, but migrations, provider integrations, tax compliance review, automated tests and production hardening remain. See `docs/IMPLEMENTATION_STATUS.md` and `docs/modules/BUSINESS_SUITE.md`. Do not process real payments or production stock until those checks are complete.

## Product decisions (preserved)

- Roles: `CENTRAL_MANAGER`, `SHOPKEEPER`, `CUSTOMER`, `DELIVERY_PERSONNEL`. There is no separate Super Admin role.
- One Shopkeeper account provides both Inventory Manager and Sales Manager workspaces.
- Central warehouse stock and each shop's stock are separate locations.
- Customers can browse multiple shops. Checkout must create one order, bill and payment record per shop.
- Customer payments belong to each shop; the platform does not collect customer money centrally.
- Platform subscriptions are a separate charge from the Central Manager to Shopkeepers.
- Shop delivery is optional and shop-owned; delivery pay may be salary or commission.
- Prepared products can consume recipe ingredients; stock must never become negative.
- Batch/expiry tracking and FEFO allocation are required.

## Stack

- Frontend: React 19, Vite, React Router, Tailwind CSS v4, Axios, Lucide, Recharts.
- Backend: Node.js ESM, Express 5, JWT, bcryptjs, Zod.
- Database: PostgreSQL + Prisma ORM 7.10.1 with `@prisma/adapter-pg`.
- Architecture: modular monolith with REST API.

## Prerequisites

Use Node.js 26.x and npm 11+, PostgreSQL, and a database named `stockmate` (or update the connection string).

## Setup on Windows PowerShell

### 1. Backend

```powershell
cd StockMate\backend
Copy-Item .env.example .env
# Edit .env and set DATABASE_URL and a long random JWT_SECRET
npm install
npx prisma validate
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

Backend default: `http://localhost:5000`; health endpoint: `http://localhost:5000/api/health`.

Set these values in `backend/.env`:

```env
PORT=5000
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/stockmate?schema=public"
JWT_SECRET="replace-with-a-long-random-secret-at-least-32-characters"
JWT_EXPIRES_IN="1d"
CLIENT_ORIGIN="http://localhost:5173"
NODE_ENV="development"
CENTRAL_MANAGER_EMAIL="manager@example.com"
CENTRAL_MANAGER_PASSWORD="Use-A-Strong-Password-Here"
```

The seed creates a Central Manager only when both manager credentials are configured. It does not create a public admin registration route.

### 2. Frontend (new terminal)

```powershell
cd StockMate\frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Frontend default: `http://localhost:5173`.

## Main API routes currently wired

- `GET /api/health`
- `POST /api/auth/register` — customer/shopkeeper registration
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/central/warehouse/dashboard`
- `GET|POST /api/central/warehouse/suppliers`
- `PATCH|DELETE /api/central/warehouse/suppliers/:id`
- `GET|POST /api/central/warehouse/products`
- `PATCH /api/central/warehouse/products/:id`
- `GET|POST /api/central/warehouse/warehouses`
- `POST /api/central/warehouse/locations`
- `POST /api/central/warehouse/purchases`
- `POST /api/central/warehouse/stock-adjustments`
- `GET /api/central/warehouse/movements`
- `GET|POST /api/shop/recipes` — list recipes and create a new version for a prepared product.
- `PATCH /api/shop/recipes/:id/active` — activate/deactivate a recipe version.
- `POST /api/shop/recipes/:id/consume` — controlled recipe ingredient-consumption operation.
- `GET|POST /api/shop/catalogue` — shop-owned sale prices, GST rates and per-product delivery settings.
- `POST /api/shop/pos`, `GET /api/shop/sales` — transactional POS, stock/recipe deduction, invoice and payment record.
- `GET|PUT /api/shop/payments/settings`, `GET /api/shop/payments`, `PATCH /api/shop/payments/:orderId` — shop-owned customer payment configuration and records.
- `GET|PUT /api/shop/delivery/settings`, `GET|POST /api/shop/delivery/people`, `GET|POST /api/shop/delivery/assignments` — optional shop delivery and personnel.
- `GET /api/shop/orders`, `PATCH /api/shop/orders/:orderId` — shop order processing; accepting an order deducts stock.
- `GET /api/customer/shops`, `GET /api/customer/shops/:shopId/products`, `POST|GET /api/customer/orders` — marketplace and split multi-shop checkout.
- `GET /api/central/plans`, `POST /api/central/plans`, `GET|POST /api/central/subscriptions`, `PATCH /api/central/subscriptions/:id`, `POST /api/central/subscriptions/:id/payments` — subscription management.
- `GET /api/shop/reports`, `GET /api/central/reports` — shop and central reports.
- `GET|PUT /api/shop/website` — About/Contact and marketplace publishing settings.
- `GET /api/delivery/assignments`, `PATCH /api/delivery/assignments/:id` — delivery-personnel workflow.

All warehouse routes require a valid Central Manager JWT. The server loads the user from the database in the shared authentication middleware before applying role authorization.

## Important business invariants for remaining implementation

1. Derive `shopId` from authenticated membership; never trust an arbitrary client-supplied shop ID.
2. Keep central warehouse, shop godown and shop counter as distinct stock locations.
3. Every stock change must update balance, batch ledger and movement record in one transaction.
4. Use serializable transactions/locking and reject negative stock.
5. Use FEFO only for eligible, non-expired batches; reconcile allocations on transfer receipt.
6. Snapshot item name, unit price, tax and cost on completed bills/orders. The current SaleItem stores product, quantity, unit price, cost snapshot and recipe version; full tax document fields remain to be added.
7. Split multi-shop carts into independent shop orders and shop payment records.
8. Keep customer payments separate from subscription payments.
9. Never silently delete completed financial or stock records; use reversals/refunds/adjustments.
10. Verify online payment provider webhooks before marking a payment as paid. No live payment gateway is configured in this package.

## Documentation

- `docs/PROJECT_SPECIFICATION.md` — recovered product requirements.
- `docs/ARCHITECTURE.md` — system boundaries and data flow.
- `docs/IMPLEMENTATION_STATUS.md` — implemented vs pending work (read before demo).
- `docs/INTEGRATION_CHECKLIST.md` — next engineering sequence.

## Security note

Never commit `.env`. Replace all example secrets. Configure production CORS with an exact origin allowlist, HTTPS, backups, monitoring, audit logs, rate limits and payment-provider signature verification before deployment.

## Latest development increment: Shop Inventory

The Shop Inventory module is available under `backend/src/modules/shop-inventory` and is mounted at `/api/shop/inventory`. It provides shop-owner-scoped balances, dashboard alerts, stock adjustments, FEFO batch reduction, and movement history. The frontend Inventory page consumes these endpoints.

See `docs/modules/SHOP_INVENTORY.md` for endpoint details, example requests, and known schema limitations. This is an implemented development increment, not a claim that the entire StockMate platform is complete.

## Stock transfer workflow (new increment)

The stock-transfer module is wired at `/api/stock-transfers` and has role-scoped routes:

- `GET /api/stock-transfers` — Central Manager sees platform requests; Shopkeeper sees transfers addressed to their own shop.
- `POST /api/stock-transfers/requests` — Shopkeeper requests stock from a central warehouse location to one of their own stock locations. Body: `{ "sourceLocationId": "...", "destinationLocationId": "...", "items": [{ "productId": "...", "quantity": "2.000" }] }`.
- `PATCH /api/stock-transfers/:id/decision` — Central Manager approves or rejects. Body: `{ "decision": "APPROVED" }` or `{ "decision": "REJECTED" }`.
- `POST /api/stock-transfers/:id/dispatch` — Central Manager dispatches an approved transfer. The service allocates eligible batches FEFO, decreases central batch/balance quantities and writes transfer-out movements in a serializable transaction.
- `POST /api/stock-transfers/:id/receive` — Shopkeeper confirms received quantities. Body: `{ "items": [{ "transferItemId": "...", "receivedQuantity": "2.000" }] }`. The service creates destination batches, updates shop balances and writes transfer-in movements. A short receipt is marked `DISCREPANCY`.

The new UI is available at `/central/transfers` and `/shop/transfers`. The current UI supports full-receipt confirmation; partial receipt quantities and discrepancy resolution are recorded through the API but need a dedicated reconciliation screen in a later increment.

### Transfer safety notes

- Source location must belong to a central warehouse; destination must belong to the authenticated Shopkeeper's shop.
- Only Central Manager can approve/reject and dispatch.
- Only the destination Shopkeeper can receive.
- Quantities are limited to three decimal places.
- Expired batches are excluded from dispatch allocation.
- Do not use this module for live stock until Prisma validation, migrations, API integration tests and concurrent dispatch/receipt tests have been run against your own PostgreSQL database.


## Recipe management (new increment)

Shopkeepers can create versioned recipes for prepared products, activate/deactivate versions, and define ingredient quantities per output unit. The recipe consumption service deducts unexpired ingredient batches using FEFO, updates shop stock balances and records `RECIPE_CONSUMPTION` movements in a serializable transaction. POS checkout now calls the exported `consumeRecipeInTransaction(tx, ...)` helper in the same sale transaction. See [`docs/modules/RECIPE_MANAGEMENT.md`](docs/modules/RECIPE_MANAGEMENT.md) and [`docs/modules/BUSINESS_SUITE.md`](docs/modules/BUSINESS_SUITE.md).


## Six business modules (new cumulative increment)

The following modules are now wired into the app: POS/GST totals and printable invoice summary; customer marketplace with separate order/payment per shop; shop-owned payment settings and payment records; optional shop delivery with per-product free/charged delivery and personnel; Central Manager subscription plans and manual billing records; and shop/central reports. Customer registration provisions a Customer profile. See [`docs/modules/BUSINESS_SUITE.md`](docs/modules/BUSINESS_SUITE.md) for endpoints, request examples, database changes and known limitations.

### Apply the updated Prisma 7 database schema

This update adds `ShopProduct`, Customer/User and OrderItem/Product relations, delivery fields, and order address fields. From PowerShell:

```powershell
cd StockMate\backend
npx prisma format
npx prisma validate
npx prisma migrate dev --name business_suite_modules
npx prisma generate
```

Review and back up an existing database before applying the migration. Prisma CLI validation and migration were not run in the package-generation environment.

### Important boundaries

- Customer orders are split into independent shop orders and shop payment records. The Central Manager does not collect customer payments.
- Shopkeeper subscription charges are separate and recorded in `SubscriptionPayment`.
- Payment gateway collection/webhooks are not connected; online payment options must remain disabled until a provider is integrated.
- GST is currently a percentage total, not a fully compliant Indian GST invoice. GSTIN, HSN/SAC, CGST/SGST/IGST split and accountant-reviewed rounding remain required.
- Subscription status is managed, but global subscription entitlement enforcement is still required.
- Delivery salary/commission values are stored; payout processing is not included yet.

## Vercel deployment (serverless)

The project now includes a root `vercel.json` and `api/index.js`. Vercel serves `frontend/dist` as static assets and sends `/api/*` requests to one serverless Express function. No long-running Express server is required in production. Use Node.js 26.x and a managed PostgreSQL provider with a pooled connection URL.

See [`docs/VERCEL_DEPLOYMENT.md`](docs/VERCEL_DEPLOYMENT.md) for environment variables, migration/seed steps, storage guidance and production checks. The public homepage is `/`; published shop storefronts use `/store/:shopId`. Central Managers edit the platform homepage at `/central/website`; Shopkeepers edit their own storefront at `/shop/settings`.

### New final-project modules

- Central user/shopkeeper activation management and central warehouse setup UI.
- Admin-editable public homepage hero carousel, feature cards, About and Contact content.
- Shopkeeper-editable public storefront hero carousel, About and Contact content, with published product cards.
- Serverless deployment configuration and pooled PostgreSQL defaults.
