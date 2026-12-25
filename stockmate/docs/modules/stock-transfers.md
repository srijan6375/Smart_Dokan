# Stock transfers

## Lifecycle

`REQUESTED → APPROVED → DISPATCHED → RECEIVED`

Alternate terminal paths: `REQUESTED → REJECTED`; dispatched stock with a short receipt ends in `DISCREPANCY` for reconciliation.

## Responsibilities

- Shopkeeper creates requests from a central warehouse location to a stock location owned by that shop.
- Central Manager approves/rejects requests and dispatches approved transfers.
- Dispatch uses FEFO allocation across non-expired batches and records each source batch allocation.
- Shopkeeper confirms receipt. Destination batches inherit the source batch number, unit cost and expiry date. Received quantity updates shop stock and stock movement history.

## Important follow-up

A physical shortage after dispatch is recorded as a discrepancy, not silently added to shop stock. A dedicated Central Manager reconciliation action must be implemented before resolving the discrepancy status. The current UI confirms full receipt only; API clients can submit per-line received quantities.
