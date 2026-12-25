# StockMate setup

## A. Run on your computer
1. Install Node.js 26 and PostgreSQL 16 or newer. Check with `node -v`.
2. Unzip the project and open a terminal in the `stockmate` folder (the one with `backend` and `frontend`).
3. Create the database: `createdb -U postgres stockmate` (or create `stockmate` in pgAdmin).
4. Open `.env` and replace `YOUR_PG_PASSWORD`, the admin email and the admin password (12+ characters).
   Write special characters in the database password in URL form (`@` is `%40`, `#` is `%23`).
5. Install: `npm install` then `npm install --prefix frontend`
6. Prepare the database:
       npm run prisma:generate
       npm run db:migrate
       node backend/prisma/seed.js
7. Terminal 1 (API): `node backend/src/server.js`
8. Terminal 2 (website): `npm run dev`
9. Open http://localhost:5173 and log in with the admin email and password.
10. Check the API at http://localhost:5000/api/health

First use: admin adds warehouse, supplier, product and purchase on "Add stock". Register a shop, request a transfer, approve and dispatch it as admin, receive it, move it to Counter, add it to the catalogue, then sell it.

## B. Deploy to Vercel (two projects, one repository)
1. Create a database at neon.tech. Copy the direct and pooled connection strings.
2. Put the **direct** string in `.env`, run `npm run db:migrate` and `node backend/prisma/seed.js`, then restore the local value.
3. Push the project to GitHub. `.env` files must not be uploaded.
4. Frontend project: import the repository, Root Directory `frontend`, preset Vite, deploy, copy its address.
5. Backend project: import the same repository, Root Directory `backend`, preset Other. Add
   `DATABASE_URL` (pooled), `JWT_SECRET` (new random value), `JWT_EXPIRES_IN=1d`, `DB_POOL_MAX=2`,
   `CLIENT_ORIGIN` (frontend address, no trailing slash). Deploy and open `/api/health`.
6. In the frontend project add `VITE_API_URL=https://YOUR-BACKEND.vercel.app/api`, then redeploy it.

## Common problems
| Error | Fix |
|---|---|
| `DATABASE_URL and JWT_SECRET must be configured` | Run commands from the `stockmate` folder; on Vercel add both variables and redeploy |
| `Origin is not allowed by CORS` | `CLIENT_ORIGIN` must match the address in the browser exactly |
| `password authentication failed` | Check the password in `DATABASE_URL` |
| `relation ... does not exist` | Run `npm run db:migrate` against that database |
| Login fails for admin | Run the seed against the same database |
