# Architecture

SmartDokan uses a modular monolith: one Express application and one PostgreSQL database, separated internally by business modules.

```mermaid
flowchart TD
  UI[React + Vite Frontend] --> API[Express REST API]
  API --> AUTH[Authentication / RBAC]
  API --> INV[Inventory & Warehouse]
  API --> POS[Recipes & POS]
  API --> ORD[Customer Orders]
  API --> PAY[Shop Payments]
  API --> SUB[Shopkeeper Subscriptions]
  API --> DEL[Delivery]
  API --> REP[Reports & Notifications]
  AUTH --> DB[(PostgreSQL / Prisma)]
  INV --> DB
  POS --> DB
  ORD --> DB
  PAY --> DB
  SUB --> DB
  DEL --> DB
  REP --> DB
```

Modules share database transactions where a business operation crosses module boundaries. For example, a POS sale and its stock movements must commit or roll back together.
