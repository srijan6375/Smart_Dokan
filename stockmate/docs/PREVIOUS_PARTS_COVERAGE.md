# Previous SmartDokan conversation parts included in this bundle

This file records all functional areas discussed in the staged conversation so they are not lost during consolidation.

| Part | Topic | Included in this archive |
|---|---|---|
| 1 | Architecture and database design | Specification, architecture diagram, Prisma baseline |
| 2 | Authentication and roles | Express auth routes, JWT middleware, React auth |
| 3 | Central warehouse, suppliers and purchases | Prisma entities and integration checklist; full CRUD/service completion remains |
| 4 | Shop inventory and stock transfers | Prisma stock, transfer and allocation entities; FEFO/approval service completion remains |
| 5 | Recipe management and POS | Recipe, recipe item, Sale, SaleItem, SalePayment schema; transaction service still required |
| 6 | Customer auth, cart and split multi-shop orders | Customer, Cart, CartItem, Order and OrderItem schema; checkout service still required |
| 7 | Independent shop payments | ShopPaymentSettings and Payment schema; provider adapters/webhooks/refunds remain |
| 8 | Delivery management | DeliverySettings, DeliveryPerson, DeliveryAssignment schema; transition/commission service remains |
| 9 | Shopkeeper subscriptions | SubscriptionPlan, ShopSubscription and SubscriptionPayment schema |
| 10 | Reports and notifications | Notification schema and report route baseline; complete reports/notification APIs remain |
| 11 | React frontend | Role dashboards, auth, navigation, inventory, POS starter and customer order screens |

## Recovered earlier corrections
- Stock transfers must support multiple batch allocations through `TransferAllocation`, not overwrite one batch ID on a transfer item.
- Customer checkout must split one cart into one order per shop.
- Customer payment records must remain shop-specific and separate from platform subscription payments.
- Do not permit negative stock.
- Use Decimal values for quantities and money.
- Verify online payment using signed provider webhooks.
- Central Manager is seeded, not publicly registered.
