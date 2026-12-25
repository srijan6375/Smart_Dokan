# Engineering integration checklist

Recommended completion order:

1. Validate schema and migrations against PostgreSQL; review constraints/indexes and add missing relations before building more APIs.
2. Finish shop tenant resolution and membership authorization; add tests proving one shop cannot read another shop's data.
3. Implement shop inventory locations, balances, batches and movement ledger.
4. Implement transfer state machine and FEFO batch allocations with concurrency-safe transactions.
5. Implement recipes with immutable version/cost snapshots and atomic ingredient deduction.
6. POS, printable invoice summary and recipe-connected stock deduction are implemented as an initial increment; complete India GST compliance, refunds and reconciliation.
7. Customer marketplace and multi-shop order/payment splitting are implemented; add pending-order stock reservation, cancellations and full fulfillment tests.
8. Shop-owned payment settings and manual payment records are implemented; add gateway checkout, signed/idempotent webhooks and refunds. Keep subscription payment tables separate.
9. Central subscription plans, assignment and manual payment records are implemented; enforce subscription entitlements, renewal and expiry.
10. Optional shop delivery, personnel and assignment status are implemented; add compensation accrual/payouts and tracking.
11. Complete website builder and media upload policy.
12. Complete real-data dashboards/reports, exports, notifications, accessibility and responsive QA.
13. Add unit/integration/e2e tests, concurrency tests, audit trail review, backup/restore and production hardening.

Do not skip database transactions, authorization tests or webhook verification for financial/stock workflows.
