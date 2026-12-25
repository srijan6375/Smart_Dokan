# Integration and completion checklist

This is the work required before calling SmartDokan complete.

- [ ] Validate `prisma/schema.prisma` with `npx prisma validate`.
- [ ] Reconcile all Prisma relation names and add missing reverse relations.
- [ ] Add database constraints/indexes for idempotency, unique shop ownership and stock ledger lookups.
- [ ] Add seed for Central Manager, central warehouse, warehouse stock location and subscription plans.
- [ ] Implement supplier CRUD and purchase invoice idempotency.
- [ ] Implement FEFO allocation with row locking and decimal-safe arithmetic.
- [ ] Implement transfer discrepancy records and resolution workflow.
- [ ] Implement recipe versioning and POS stock deduction in one transaction.
- [ ] Implement stock reservation for online orders and release on cancellation/rejection.
- [ ] Implement split multi-shop checkout and separate bills/payments.
- [ ] Implement provider-specific payment adapters and signature-verified webhooks.
- [ ] Implement refund reconciliation and immutable payment audit trail.
- [ ] Implement subscription renewal, expiry scheduler and immutable plan price snapshots.
- [ ] Implement delivery assignment transitions and exactly-once commission.
- [ ] Align frontend API response shapes with backend controllers.
- [ ] Replace every placeholder FeaturePage with a working page.
- [ ] Add validation, rate limits, security headers, CORS allowlist and request logging.
- [ ] Add automated unit, integration and end-to-end tests.
- [ ] Test with multiple shops and concurrent stock deductions.
- [ ] Configure backups, monitoring, HTTPS and production secrets.

Do not expose secret payment-provider keys to the browser or store them in plain database fields.
