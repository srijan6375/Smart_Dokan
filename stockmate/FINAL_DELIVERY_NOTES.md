# StockMate — Final Consolidated Project Package

This package consolidates the latest cumulative implementation and the project documentation supplied across the earlier StockMate ZIP updates. The integrated source in the root is based on the latest All-Six-Business-Modules package. Older baseline documentation is preserved under `docs/reference/` for traceability; it does not replace the integrated source.

## Finalized product decisions
- Central Manager is the highest operational role; no separate Super Admin role.
- One Shopkeeper account covers inventory and sales management.
- Central warehouse and shop stock locations remain separate.
- Customer accounts can browse multiple shops and submit a multi-shop cart; orders are split into shop-specific orders.
- Each shop owns its customer billing and payment records. The platform does not collect customer payments centrally.
- Central Manager manages Shopkeeper subscription plans and subscription billing separately.
- Delivery is optional and managed by each shop; personnel can be paid by salary or commission.
- Prepared products can consume recipe ingredients; batches and expiry are tracked and FEFO is used.

## Included modules
1. Authentication and role-based access.
2. Central warehouse, suppliers, purchasing and stock adjustments.
3. Shop inventory, batches, stock movements and alerts.
4. Stock transfer request, approval, dispatch and receipt workflow.
5. Recipe versioning and ingredient-consumption service.
6. Shop POS, sales and invoice summary.
7. Customer marketplace and multi-shop order splitting.
8. Shop-owned payment settings and payment records.
9. Optional shop delivery, personnel and assignments.
10. Central subscription plans, subscriptions and payment records.
11. Shop and central reporting endpoints.
12. React/Vite frontend pages and dashboard layouts.
13. Public StockMate landing page with rotating image hero, feature cards, shop discovery, About and Contact sections.
14. Central Manager editor for public homepage hero slides, feature cards, About and Contact.
15. Shopkeeper storefront editor for shop-specific hero slides, About and Contact, plus public published shop pages.
16. Central user/shopkeeper account list, search and activate/deactivate controls.
17. Central warehouse UI for warehouse/location setup, central products and suppliers.
18. Vercel serverless API entry point, same-origin API rewrites, low PostgreSQL pool default and deployment guide.

## Stack
- Node.js ESM, Express 5
- PostgreSQL, Prisma ORM 7 and `@prisma/adapter-pg`
- React 19.3, Vite 8.4, React Router 7, Tailwind CSS 4

## Setup
See `README.md`, `START_HERE.txt` and `docs/VERCEL_DEPLOYMENT.md`. Local development uses the separate Vite and Express commands. Vercel deployment uses the root `vercel.json` with one serverless Express API function and a static frontend build. Configure the Vercel environment variables and managed PostgreSQL connection; generate Prisma Client during build and apply migrations from a trusted environment. Do not commit secrets.

## Verification status
The archive is consolidated and its ZIP integrity is checked. JavaScript backend syntax and frontend JSX/JS transpilation syntax were checked as part of packaging. A full dependency install and production build could not be completed in this environment because the package installation timed out. This environment does not have your PostgreSQL database or your configured payment/delivery providers, so database migration, end-to-end workflow testing, live payment verification, Indian GST compliance review and production deployment are not certified by this ZIP. Treat this as a complete consolidated development package, not a production-certified service.
