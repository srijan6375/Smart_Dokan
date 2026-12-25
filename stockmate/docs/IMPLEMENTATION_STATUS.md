# StockMate implementation status

This is an integrated development build. The source modules are wired together, but the application has not been certified for production money or inventory operations.

| Area | Current implementation | Remaining production work |
|---|---|---|
| Platform roles | Central Manager, Shopkeeper, Customer and Delivery Personnel login and role-protected workspaces | MFA, password reset, session refresh/revocation, security review |
| Public StockMate homepage | Responsive animated hero carousel, feature cards, shop discovery, About and Contact sections; Central Manager can edit hero slides, About and Contact | Add managed media uploads, SEO editor and analytics/consent controls |
| Public shop storefronts | Published shop pages with hero slider, catalogue, About and Contact; shopkeeper can edit and publish their storefront | Managed media uploads, custom domains, richer theme/layout editor |
| User management | Central Manager can list, search, activate and deactivate users/shopkeepers | Staff invitation, role assignment, audit trail and account recovery |
| Central warehouse | Warehouse creation, product/supplier/purchase/stock adjustment APIs, stock movement ledger and central-to-shop transfer workflow | Full warehouse operations UI, barcode workflows, reconciliation and integration tests |
| Shop inventory | Shop-scoped balances, alerts, adjustments, FEFO batches and movement history | Full location setup UX and regression/concurrency tests |
| Stock transfers | Approval, dispatch and receipt APIs, batch allocation and discrepancy state | Partial receipt/reconciliation UI and concurrency tests |
| Recipes and POS | Versioned recipes, recipe consumption in POS transaction, sales and payment records | GST-compliant invoice format, refunds, reconciliation and automated tests |
| Marketplace | Published shop/product discovery, separate cart orders per shop, shop-owned payment records | Address book, stock reservation, cancellation/refund workflow and delivery tracking |
| Payments | Shop-owned settings and manual payment records | Gateway integration, signed webhooks, idempotency and refunds; do not enable online collection yet |
| Delivery | Optional delivery settings, personnel and assignment workflow | Zones, GPS, proof of delivery, payroll/commission ledger, payouts and notifications |
| Subscriptions | Plans, assignment, lifecycle and manual payment records | Gateway, renewal reminders and backend entitlement enforcement |
| Reporting | Shop and central reports | Exports, tax reports, reconciliation and independent financial validation |
| Deployment | Vercel static frontend + Express serverless function configuration | Configure managed PostgreSQL, migrate, test, monitor and verify production settings |

The project documentation and API notes in `docs/modules/` describe the existing business workflows. No claim is made that untested workflows are production-safe.
