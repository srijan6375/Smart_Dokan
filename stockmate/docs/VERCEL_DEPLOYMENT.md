# StockMate Vercel deployment

This package is configured as a Vercel monorepo: the Vite client is built into `frontend/dist`, while the Express API is exposed through the Node.js serverless function at `api/index.js`.

## Required Vercel environment variables

Set these for Production (and Preview if required):

- `DATABASE_URL`: PostgreSQL connection string. Prefer a provider's pooled/serverless connection URL (Neon, Supabase pooler, or equivalent) and retain TLS settings supplied by the provider.
- `JWT_SECRET`: a unique random secret with at least 32 characters.
- `JWT_EXPIRES_IN`: normally `1d`.
- `NODE_ENV`: `production`.
- `DB_POOL_MAX`: `2` as a conservative per-function-instance pool default; tune against the database provider's connection limit.
- `CLIENT_ORIGIN`: production site origin, e.g. `https://your-domain.vercel.app`.

Do not commit `.env` files or production credentials.

## First deployment

1. Push this repository to GitHub and import it into Vercel.
2. Keep the repository root as the Vercel project root. `vercel.json` defines the build and routing.
3. Add the environment variables above.
4. Before the first deployment, create and review the initial migration from a trusted local/CI environment with the configured database: `npx prisma migrate dev --config backend/prisma.config.ts --name init`. Commit the generated `backend/prisma/migrations` directory. For later schema changes, create a new migration in development and commit it.
5. Deploy. The Vercel build generates the Prisma client and builds the frontend.
6. Apply committed migrations to production from a trusted CI/release step using `npx prisma migrate deploy --config backend/prisma.config.ts`. Review and back up the database first. Do not run `prisma migrate dev` inside a serverless function.
6. Seed the first Central Manager from a trusted environment by setting `CENTRAL_MANAGER_EMAIL` and `CENTRAL_MANAGER_PASSWORD` and running `npm run db:seed --prefix backend` once.
7. Verify `/api/health`, login, public pages, and role-protected workflows.

## Serverless notes

- The Express app is exported from `api/index.js`; no persistent `listen()` server is started in Vercel.
- PostgreSQL is external and must be reachable from Vercel. Use a pooled connection URL and keep the connection pool small because multiple function instances can exist concurrently.
- Image fields currently accept HTTPS image URLs. For production uploads, connect an object-storage service (for example Vercel Blob or Cloudinary) and store only its URL/metadata in PostgreSQL. Do not write uploads to the function filesystem.
- Vercel functions are stateless. Do not depend on in-memory sessions, local files, or background jobs continuing after a request.
- The client uses same-origin `/api` requests in production. For local development set `VITE_API_URL=http://localhost:5000/api`.

## Important production gates

The codebase is an integrated development build, not a production certification. Before handling real customer money or stock, run migrations, test role/tenant isolation, add automated API and browser tests, configure backups/restore drills, add monitoring, and complete payment-provider, GST, refund, subscription-entitlement, and delivery-payout integrations. See `docs/IMPLEMENTATION_STATUS.md`.
