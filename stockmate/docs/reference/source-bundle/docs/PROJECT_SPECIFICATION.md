# SmartDokan — Project Specification

## Roles
- CENTRAL_MANAGER: central warehouse, shops, suppliers, stock transfers, subscription plans and platform reports.
- SHOPKEEPER: both inventory and sales dashboards for their own shop.
- CUSTOMER: browse multiple shops, cart, split checkout, order tracking.
- DELIVERY_PERSONNEL: view own assignments, update permitted delivery statuses and view earnings.

## Inventory
Central warehouse and shop inventory are separate stock locations. Products can be raw materials or ready-made goods. Purchases create product batches and stock ledger entries. Batch records include received/stored date, expiry date, supplier and cost. Transfers follow request → review → dispatch → in transit → receive → discrepancy review. FEFO means earliest-expiring eligible batch is allocated first.

## Recipe and POS
Prepared products have versioned recipes. POS sale must deduct ingredient quantities for recipe products and finished-product stock for ready-made products. All quantity and money calculations must use Decimal arithmetic. The server recalculates prices and totals and performs sale + stock deductions in one transaction. Never allow negative stock.

## Customer orders and payments
A multi-shop cart is split into independent shop orders. Each order has its own bill, delivery settings, payment options and payment record. No centralized customer payment collection. Payment success for online methods must be verified through provider-signed webhooks, never a browser redirect alone.

## Subscriptions
Subscriptions are between SmartDokan platform and shopkeeper. They are distinct from customer payments. Central Manager creates plans and confirms/records subscription payments. Expired subscriptions restrict paid shopkeeper operations but must leave account and renewal access available.

## Delivery
Each shop may enable or disable delivery. Shopkeeper manages delivery personnel, fees and free-delivery rules. Compensation can be salary-based or commission-based. Commission must be recorded once for each eligible completed delivery.

## Public websites
Shopkeeper can edit shop landing page, hero slides, About and Contact. Central Manager can edit platform landing page.
