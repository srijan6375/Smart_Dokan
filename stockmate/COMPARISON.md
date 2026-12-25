# Before and after
| Area | Before | After |
|---|---|---|
| API | One Express function | 8 functions by domain |
| Search box | Did nothing | Searches products, shops or users by role |
| Bell | Fixed red dot | Live alerts |
| Profile | Customer placeholder | Edit name, phone, password (all roles) |
| Delivery earnings | Placeholder | Estimate from completed deliveries |
| Shop dashboard | Called a missing route | Shows today's figures |
| Central chart | Sample data | Real shop counts |
| Invalid input | 500 error | 400 with message |
| Mobile menu | Stayed open | Closes after navigation |
| Unused broken pages | 3 files | Removed |
| Prisma client | Generated TypeScript imported as .js (would fail at runtime) | Standard @prisma/client |

# Deploy
1. Create a free PostgreSQL database (e.g. Neon).
2. In the project: `npm install`, then set DATABASE_URL and run `npx prisma db push --config backend/prisma.config.ts`.
3. To create the admin, also set CENTRAL_MANAGER_EMAIL and CENTRAL_MANAGER_PASSWORD (12+ characters) and run `node backend/prisma/seed.js`.
4. Push to GitHub, import into Vercel, set DATABASE_URL, JWT_SECRET, CLIENT_ORIGIN (your site URL).

# Round 2: problems found and fixed
| Problem | Fix |
|---|---|
| New shops had no stock location, so billing failed | Counter and Godown created automatically |
| No screen to add warehouses, suppliers, products or purchases | New "Add stock" page |
| Transfer form asked for database IDs | Dropdowns |
| No godown to counter movement | New "Godown & customers" page |
| No customer list for shops | Added to the same page |
| Warehouse input errors showed as server errors | Correct error codes |

# Still missing from the README
Staff accounts and separate Inventory/Sales Manager logins, product categories, manufacturing date, website logo, business hours, social links, featured products, theme and preview, printed receipts, payment gateway, database migration files, automated tests.

# Round 3: added
| Area | Before | After |
|---|---|---|
| Staff | None | Owner creates Inventory or Sales Manager logins with server-enforced permissions |
| Products | No category or manufacturing date | Both added |
| Storefront | No logo or featured items | Logo URL, featured products shown first |
| Receipts | None | Printable from "Receipts" |
| Payments | Manual records | Test-only payment on "My orders" (no money moves) |
| Database | No migrations | Two migrations |
| Tests | None | One end-to-end API test |

## Updating the database
- New empty database: `npm run db:migrate`
- Database already created with `prisma db push` from an earlier version: back it up, run
  `npx prisma migrate resolve --applied 0_init --config backend/prisma.config.ts`, then `npm run db:migrate`.

## Tests
`TEST_DATABASE_URL=<empty migrated test database> npm test`. Never point this at real data.
