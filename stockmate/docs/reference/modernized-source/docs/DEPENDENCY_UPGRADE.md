# SmartDokan dependency modernization (19 December 2026)

## Version policy

This bundle targets the newest supported **stable** Prisma ORM major for PostgreSQL, Prisma ORM 7. Prisma ORM 8 is currently a release candidate, not a stable release, so it is intentionally not used for a project intended to become a dependable shop-management system. The official Prisma release-status page reports Prisma 8 as an RC and Prisma 7 as maintained; Prisma 6 is unsupported.

The backend and frontend manifests have been refreshed to current package lines. The Node runtime baseline is Node.js 22.16+ (Vite 8 requires a recent Node 22 release; Prisma 7 requires Node 20.19+ and recommends Node 22).

## Important Prisma ORM 7 changes already applied

- Replaced `prisma-client-js` with `prisma-client` and an explicit generated-client output directory.
- Removed the connection URL from `schema.prisma` and moved it to root-level `prisma.config.ts`.
- Added the PostgreSQL driver adapter `@prisma/adapter-pg` and `pg`.
- Updated runtime and seed code to instantiate Prisma Client with `PrismaPg`.
- Added explicit Prisma generate, format, validate, migrate, deploy, Studio and seed scripts.
- Prisma 7 no longer automatically generates the client after migrations and no longer automatically seeds after `migrate dev`; the commands below explicitly perform each step.

## Fresh installation

Use Node.js 22.16 or newer and npm 10.9 or newer.

```bash
cd backend
cp .env.example .env
npm install
npm run prisma:format
npm run prisma:validate
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run db:seed
npm run dev
```

In another terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Upgrade an existing local installation

Back up the PostgreSQL database first. Then remove old generated Prisma Client output and regenerate with Prisma 7:

```bash
cd backend
rm -rf node_modules package-lock.json src/generated/prisma
npm install
npm run prisma:format
npm run prisma:validate
npm run prisma:generate
```

Review the generated migration before applying it to any database with existing data. Do not run `migrate reset` against a database containing data you need.

## Verification boundary

This environment did not have registry/network access long enough to install npm dependencies, and no PostgreSQL connection was supplied. Therefore the updated manifests and source changes are included, but dependency installation, Prisma schema validation/generation, migrations, frontend production build and database integration tests have **not** been executed here. Run the commands above on your machine and share any error output for correction.

The project source bundle remains a development foundation: some business modules documented in the earlier parts are still partial and need service/controller integration. Updating package versions does not make unfinished modules production-ready by itself.
