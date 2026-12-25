# SmartDokan

A modular-monolith shop inventory, POS, ordering and delivery platform for small tea/fast-food centres and grocery shops.

## Stack
- Frontend: React + Vite + Tailwind CSS v4 + React Router + Axios + Recharts + Lucide
- Backend: Node.js + Express + PostgreSQL + Prisma + JWT + bcrypt
- Architecture: modular monolith with role-based APIs

## Business rules carried forward
- Roles: `CENTRAL_MANAGER`, `SHOPKEEPER`, `CUSTOMER`, `DELIVERY_PERSONNEL`.
- No separate Super Admin role. Central Manager is the highest operational role.
- Central warehouse stock and each shop's stock are separate.
- A shopkeeper account has both Inventory Manager and Sales Manager workspaces.
- Customer carts can contain products from multiple shops, but checkout creates a separate order and bill for each shop.
- Customer payments are shop-specific. Central Manager never collects customer order payments.
- Central Manager separately charges shopkeepers through subscriptions.
- Raw ingredients and ready-made goods are supported. Recipes deduct ingredient stock when prepared products are sold.
- Optional shop-owned delivery, with free/charged delivery and salary/commission personnel compensation.
- Batch dates, expiry, supplier invoices, stock transfers, FEFO and stock ledger are part of inventory design.

## Repository structure
```text
SmartDokan/
├── backend/
│   ├── prisma/
│   ├── src/
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   ├── package.json
│   ├── vite.config.js
│   └── .env.example
└── docs/
```

## Setup
1. Install Node.js LTS and PostgreSQL.
2. Create a PostgreSQL database named `smartdokan`.
3. Copy `backend/.env.example` to `backend/.env` and set a strong JWT secret and database URL.
4. In `backend/`, run:
   ```bash
   npm install
   npx prisma generate
   npx prisma migrate dev --name init
   npm run seed
   npm run dev
   ```
5. In `frontend/`, run:
   ```bash
   npm install
   npm run dev
   ```
6. Frontend runs at `http://localhost:5173`; backend defaults to `http://localhost:5000`.

## Important status
This ZIP consolidates the code and decisions from the SmartDokan conversation into one project structure. The earlier conversation contained staged code snippets and design drafts, not a single tested repository. Therefore this archive is a consolidated development baseline, **not a claim that every business workflow is production-complete or verified**.

Before real use, complete the integration checklist in `docs/INTEGRATION_CHECKLIST.md`. In particular, validate the Prisma schema and migrations, align endpoint response shapes, complete provider webhooks, implement full stock reservation/discrepancy handling, and add automated tests. Do not use sample dashboard values as real business data.

## Modern dependency baseline

This revision targets Node.js 22.16+, React 19.3, Vite 8, Tailwind CSS 4, Express 5 and the newest supported stable Prisma ORM 7 line for PostgreSQL. Prisma ORM 8 is still a release candidate as of 19 December 2026, so this project deliberately uses stable Prisma 7 rather than an RC for its database layer. See [Dependency Upgrade](docs/DEPENDENCY_UPGRADE.md) for the Prisma 7 migration details and exact install steps.

**Important:** the environment used to prepare this ZIP could not complete npm registry installation or connect to PostgreSQL. The updated dependency manifests and Prisma 7 code changes are included, but you must run the install, schema validation, generation, migration and build commands before treating this revision as verified.
