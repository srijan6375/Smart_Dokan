# SmartDokan — recovered product specification

## Purpose
A multi-shop inventory, POS, ordering and optional delivery platform designed for small grocery shops, tea stalls and fast-food centres.

## Roles
- Central Manager: platform-level warehouse, supplier/catalogue administration, shop oversight, transfer approvals, shopkeeper subscriptions and platform reports.
- Shopkeeper: one account with Inventory Manager and Sales Manager workspaces; manages its own shop stock, products, sales, customer orders, payment settings, delivery and public shop page.
- Customer: authenticated marketplace user who can browse several shops and place orders.
- Delivery Personnel: shop-linked delivery worker who sees assigned deliveries and compensation records.

No separate Super Admin role is part of the specification.

## Inventory model
Central warehouse and shop inventory are distinct. A shop can maintain a godown and counter stock locations. Product types include raw materials, ready-made goods and prepared goods. Purchases record supplier invoice, purchase date, quantity, unit cost, batch and expiry. Every stock change needs an auditable movement. FEFO allocation applies to expiry-sensitive stock. Expired stock is excluded from normal sale. Negative stock is prohibited.

## Transfers
The intended lifecycle is REQUESTED → APPROVED/REJECTED → DISPATCHED → IN_TRANSIT → RECEIVED or DISCREPANCY. A transfer must preserve per-batch allocations and compare dispatched vs received quantity. Discrepancies require review and a traceable resolution.

## Recipes and POS
Prepared menu products can reference raw-material ingredients and quantities. A sale consumes ingredients atomically and snapshots recipe version and costs. POS supports a simple receipt and GST billing. Money uses decimal database types, never binary floating-point for persisted totals.

## Marketplace and money boundaries
Customers may add products from multiple shops. Checkout splits the cart into one order per shop, with separate shop bill and payment. The platform does not collect customer payments centrally. A shop controls its own cash/UPI/card/online/COD settings. Platform subscription charges to Shopkeepers are a separate financial domain and are managed by the Central Manager.

## Delivery
Each shop can enable/disable delivery, configure delivery fee/free threshold, manage delivery personnel and set salary or commission compensation.

## Public pages
Central Manager can manage the platform landing page. Each Shopkeeper can manage the shop landing page. Both support hero slider imagery, About and Contact content.
