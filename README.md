# SUVARNA ERP — Jewellery Business Management System

[![Build & Typecheck](https://img.shields.io/badge/Workspace%20Build-Passing-emerald)](package.json)
[![Unit & Mocked Tests](https://img.shields.io/badge/Offline%20Tests-224%20Passed%20%2F%2026%20Suites-emerald)](apps/backend/src)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20.x-blue)](package.json)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue)](docker-compose.yml)
[![Architecture](https://img.shields.io/badge/Architecture-Modular%20Monolith-orange)](apps/backend/src)

**SUVARNA ERP** is a full-stack jewellery business ERP system developed as a Web Technology project for small and medium-sized Indian jewellery retail businesses (such as Sonai Jewellers). Built as a TypeScript modular monolith monorepo (`apps/backend`, `apps/frontend`, `packages/shared`), it combines counter billing, old-gold exchange handling, configurable GST calculations, customer khata ledgers, specific-identification inventory tracking, returns/refunds, profitability reporting, and customer retention workflows.

---

## Table of Contents

- [Project Overview](#-project-overview)
- [Problem Statement](#-problem-statement)
- [Objectives](#-objectives)
- [Features and Modules (Implemented vs. Incomplete)](#-features-and-modules-implemented-vs-incomplete)
- [Technology Stack](#-technology-stack)
- [System Architecture](#-system-architecture)
- [Project Structure](#-project-structure)
- [Installation Instructions](#-installation-instructions)
- [Environment Configuration](#-environment-configuration)
- [Database Setup & Sample Data](#-database-setup--sample-data)
- [How to Run the Project](#-how-to-run-the-project)
- [Demo Walkthrough](#-demo-walkthrough)
- [Testing & Quality Checks](#-testing--quality-checks)
- [Backup & Disaster Recovery](#-backup--disaster-recovery)
- [Docker & Production Deployment](#-docker--production-deployment)
- [Team & Credits](#-team--credits)
- [License](#-license)

---

## Project Overview

Jewellery retail differs significantly from standard retail or FMCG stores: item values depend on daily fluctuating metal rates (24K, 22K, 20K, 18K, 14K gold and silver), purity karats, gross vs. stone vs. net weights, per-gram or fixed making charges, old-gold trade-in settlements, and statutory GST rules under HSN `7113`.

SUVARNA ERP supports both **bill-centric counter sales** (fast billing without forcing pre-tagged SKUs on every ornament) and **specific-identification tagged inventory** (`TAG-YYYY-NNNNN`) backed by PostgreSQL 16 and Prisma ORM.

---

## Problem Statement

Generic retail POS and accounting software often break down in Indian jewellery stores because of:

1. **Dynamic Metal Pricing**: Jewellery prices fluctuate with daily bullion rates for multiple gold karats and silver rather than static SKU prices.
2. **Composite Pricing & Statutory GST**: Final item values combine `(Net Weight × Rate/g) + Making Charges + Stone Charges - Discount`, with GST (default 3%, configurable) split into CGST + SGST (intrastate) or IGST (interstate).
3. **Old-Gold Trade-In Settlements**: Customers frequently exchange old ornaments while buying new jewellery; the old-gold value must reduce the net monetary payable without distorting the taxable supply base.
4. **Customer Credit (Khata) & Ledger Integrity**: Stores need chronological, auditable debit/credit customer ledgers across sales, payments, returns, refunds, and manual admin adjustments.
5. **Profitability & Retention Visibility**: Owners need item-level acquisition COGS (metal, making, stone cost), operating expense deduction, and visibility into lapsed repeat customers.

---

## Objectives

- Deliver a responsive single-screen counter billing workflow supporting live metal rates, stone deductions, making charges, discounts, old-gold trade-in items, and A4 / 80mm print layouts.
- Maintain accurate financial and weight precision using PostgreSQL `DECIMAL(12, 2)` and `DECIMAL(12, 3)` types rather than JavaScript floating-point math.
- Enforce append-only double-entry customer ledger semantics (`SALE`, `PAYMENT`, `RETURN`, `REFUND`, `CUSTOMER_CREDIT`, `ADJUSTMENT`, `OPENING_BALANCE`) and invoice version snapshots (`SalesInvoiceHistory`).
- Track tagged ornament inventory using Specific Identification Costing (`StockMovement` audit trail) alongside operating expenses for Gross Margin and Net Operating Result calculations.
- Provide sales analytics, category performance, retention CRM follow-ups, and CWE-1236-safe CSV exports guarded by HMAC-SHA-256 cookie authentication and role-based access control (`ADMIN` / `STAFF`).

---

## Features and Modules (Implemented vs. Incomplete)

### Implemented Modules & Capabilities

- **Authentication & User Administration (`AuthModule`, `UsersModule`)**
  - Password hashing with `bcryptjs` and HMAC-SHA-256 signed `session_id` HTTP-only cookies verified via `crypto.timingSafeEqual`.
  - Role-Based Access Control (`ADMIN` and `STAFF`) via `AuthGuard` and `RolesGuard`.
  - Admin user creation and account active/inactive toggling.
- **Shop Settings & Metal Rates (`SettingsModule`, `SettingsView.tsx`)**
  - Configurable shop branding, GSTIN, PAN, bank details, invoice prefix, terms & conditions, and `defaultGstRate` (defaults to `3.00%`).
  - Daily rates for Gold 24K, 22K, 20K, 18K, 14K, and Silver with date-indexed `DailyMetalRate` history and a live `MetalRateTicker` in the top bar.
- **Jewellery Category Master (`CategoriesModule`, `CategoriesView.tsx`)**
  - Category creation, editing, active/inactive toggle, metal type, default purity, HSN code, per-category GST rate, and discount rate.
- **Sales & Counter Billing (`BillingModule`, `BillingView.tsx`)**
  - Itemized calculation of gross weight, stone weight/carat, net weight, rate per gram / tola (`11.6638g`), making charges, stone charges, category or overall discounts, and CGST/SGST/IGST split.
  - Old-gold exchange entries (`OldGoldExchangeItem`) subtracted from net payable while keeping GST calculated on taxable supply value.
  - Multi-version invoice editing with immutable `SalesInvoiceHistory` snapshots, staff correction requests (`BillCorrectionRequest`), and admin bill invalidation/restoration.
  - Dual `@media print` layouts: A4 Statutory Tax Invoice (with Indian rupee words via `numberToIndianWords`) and 80mm POS thermal slip.
- **Customer Directory & Running Ledger (`CustomersModule`, `LedgerModule`, `CustomersView.tsx`, `CustomerLedgerModal.tsx`)**
  - Paginated customer search, KYC fields (PAN, GSTIN), `DEBIT`/`CREDIT` opening balances, and hard-delete protection for customers with transactions.
  - Account statements, balance recalculation/reconciliation, admin ledger adjustments, and CSV statement export.
- **Returns, Refunds & Store Credit (`ReturnsModule`, `RefundsModule`, `ReturnsView.tsx`)**
  - Return memos (`RET-YYYY-NNNN`) tied to active invoices with remaining-returnable validation and physical item condition grading (`INTACT`, `DAMAGED`, `ALTERED`, `SCRAP`).
  - Mutually exclusive settlement paths: Cash/Card/UPI monetary refund (`REF-YYYY-NNNN`) or customer store credit (`CREDITED`).
- **Inventory, Suppliers & Operating Expenses (`InventoryModule`, `ExpensesModule`, `InventoryView.tsx`)**
  - Supplier master creation/listing (`SUP-YYYY-NNNN`), tagged/bulk ornament inwarding (`TAG-YYYY-NNNNN`) with Specific Identification Costing (`metalCostPerGram`, `makingChargeCost`, `stoneCost`, `totalPurchaseCost`), stock adjustments, `StockMovement` history, aging count, and CSV valuation export.
  - Store operating expense recording (`EXP-YYYY-NNNN`) across `RENT`, `SALARIES`, `ELECTRICITY`, `MAINTENANCE`, `MARKETING`, `SECURITY`, `PACKAGING`, and `MISC`.
- **Business Analytics, Profitability & Retention CRM (`AnalyticsModule`, `ProfitabilityModule`, `RetentionModule`, `DashboardView.tsx`)**
  - Date-filtered sales KPIs, category & metal/purity breakdowns, declining category flags, daily/monthly revenue trends, payment method totals, monthly performance (MoM growth, average bill value, new vs. repeat customers), and Business Action Centre insights/targets.
  - Specific-identification COGS, gross margin, tracked vs. untracked revenue split, operating expense deduction, and net margin trends.
  - Lapsed-customer detection (configurable inactivity threshold, default 60 days) with historical `lifetimeSalesValue`, `averageOrderValue`, and CRM follow-up outreach logging (`CustomerFollowUp`) + campaign conversion metrics.
  - RFC 4180 CSV exports for Sales Register, Customer Statements, and Inventory Valuation with CWE-1236 formula injection neutralization (`csv.util.ts`).

### Partially Implemented / Not Implemented Scope

- **Purchase & Supplier Accounting**: Supplier registration and item inwarding with purchase costs are implemented, while full Purchase Orders, Purchase Invoices, and `Supplier.currentBalance` payment settlements are **not implemented**.
- **Customer Lifetime Value (CLV)**: Historical `lifetimeSalesValue` and `averageOrderValue` are calculated for lapsed customers inside `AnalyticsService.getCustomerRetention`, rather than a full predictive CLV model across all customers.
- **Walk-In Analysis**: **Not implemented** (`CreateSalesInvoiceSchema` requires a `customerId`; anonymous walk-in footfall tracking is not present).
- **Demand Forecasting / AI Features**: Historical sales trends and declining-category checks are implemented; machine-learning demand or bullion price forecasting is **not implemented**.
- **External Integrations**: BIS HUID API verification, live payment gateways, SMS/WhatsApp dispatch, and barcode/weighing-scale hardware integrations are **not implemented**.

---

## Technology Stack

### Frontend (`apps/frontend`)
| Technology | Version | Purpose |
|---|---|---|
| React | `^18.3.1` | Component UI library |
| TypeScript | `^5.4.5` | Static type checking and shared DTO consumption |
| Vite | `^5.2.11` | Dev server (proxy `/api` -> `:3000`) and production bundler |
| Tailwind CSS | `^3.4.3` | Responsive styling and `@media print` layouts |
| Lucide React | `^0.378.0` | UI icons |
| Axios | `^1.6.8` | HTTP client configured with `withCredentials: true` |

### Backend (`apps/backend`)
| Technology | Version | Purpose |
|---|---|---|
| NestJS | `^10.3.8` | Modular REST API framework (`@nestjs/common`, `@nestjs/core`, `@nestjs/config`, `@nestjs/platform-express`) |
| Prisma ORM | `^5.14.0` | Type-safe database client (`@prisma/client`) and PostgreSQL migrations |
| PostgreSQL | `16-alpine` | Relational ACID database |
| Zod | `^3.23.8` | Request schema validation |
| bcryptjs | `^2.4.3` | Password hashing |
| cookie-parser | `^1.4.6` | HTTP cookie parsing |
| Vitest & Supertest | `^1.6.0` / `^7.0.0` | Unit, mocked E2E, and integration testing |

### Shared Package & Documentation Tooling
| Package / Tool | Version | Purpose |
|---|---|---|
| `@jewellery-erp/shared` | `1.0.0` | Shared Zod schemas, DTOs, enums, and `numberToIndianWords` |
| `concurrently` | `^8.2.2` | Parallel backend/frontend dev execution |
| Docker & Nginx | Compose / `nginx:alpine` | Local PostgreSQL container and multi-stage production deployment |
| `python-docx` (optional) | `>=1.2.0` | Used only by `scripts/generate_docs.py` (`scripts/requirements.txt`) |

---

## System Architecture

SUVARNA ERP is structured as a **Modular Monolith** using npm workspaces.

```mermaid
flowchart TD
    subgraph Client ["Client Layer (Browser)"]
        UI["React 18 SPA (Vite)"]
        Print["Print Layouts (A4 Tax Invoice & 80mm Slip)"]
    end

    subgraph Proxy ["Gateway / Dev Proxy"]
        Nginx["Nginx Reverse Proxy (Prod) / Vite Proxy (Dev)"]
    end

    subgraph Backend ["NestJS Backend (:3000)"]
        Guards["AuthGuard (HMAC-SHA-256) & RolesGuard"]
        Modules["14 Domain Modules: Auth, Users, Settings, Categories, Customers, Billing, Ledger, Returns, Refunds, Inventory, Expenses, Profitability, Analytics, Retention"]
    end

    subgraph Shared ["@jewellery-erp/shared"]
        Zod["Zod Schemas, DTOs & Indian Number Words"]
    end

    subgraph Data ["Database & Backups"]
        Prisma["Prisma Client (23 Models)"]
        Postgres[("PostgreSQL 16")]
    end

    UI --> Nginx
    Print --> UI
    Nginx -->|"/api/v1/*"| Guards
    Guards --> Modules
    UI -.-> Shared
    Modules -.-> Shared
    Modules --> Prisma
    Prisma --> Postgres
```

### Request & Transaction Lifecycle
1. The React SPA sends HTTP requests via Axios (`withCredentials: true`) using the `session_id` HTTP-only cookie.
2. `AuthGuard` verifies the HMAC-SHA-256 token signature using `crypto.timingSafeEqual`, checks the 7-day expiry, loads the active user from PostgreSQL, and `RolesGuard` enforces `@Roles(...)`.
3. Controllers validate payloads with `@jewellery-erp/shared` Zod schemas.
4. Services wrap multi-table updates (e.g., creating a `SalesInvoice`, `PaymentReceipt`, `OldGoldExchangeItem`, `InventoryItem` status change, `StockMovement`, and `CustomerLedgerEntry`) inside `prisma.$transaction` blocks.

---

## Project Structure

```text
Suvarna_ERP/
├── apps/
│   ├── backend/
│   │   ├── prisma/
│   │   │   ├── migrations/             # 9 sequential PostgreSQL migrations
│   │   │   ├── schema.prisma           # 23 relational models
│   │   │   └── seed.ts                 # Default users, settings, and categories seed
│   │   ├── src/
│   │   │   ├── common/
│   │   │   │   ├── decorators/         # @CurrentUser, @Roles
│   │   │   │   ├── filters/            # AllExceptionsFilter
│   │   │   │   ├── guards/             # AuthGuard, RolesGuard
│   │   │   │   ├── security/           # HMAC session signing & security specs
│   │   │   │   └── utils/              # RFC 4180 / CWE-1236 CSV helper & specs
│   │   │   ├── modules/                # 14 NestJS modules (analytics, auth, billing,
│   │   │   │                           # categories, customers, expenses, inventory,
│   │   │   │                           # ledger, profitability, refunds, retention,
│   │   │   │                           # returns, settings, users)
│   │   │   ├── app.module.ts
│   │   │   ├── main.ts
│   │   │   ├── prisma.service.ts
│   │   │   └── phase*.spec.ts          # 10 integration / E2E test suites
│   │   ├── Dockerfile
│   │   ├── nest-cli.json
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── frontend/
│       ├── src/
│       │   ├── components/             # Views & modals (BillingView, DashboardView,
│       │   │                           # InventoryView, CustomersView, ReturnsView,
│       │   │                           # CategoriesView, SettingsView, Layout, etc.)
│       │   ├── context/AuthContext.tsx
│       │   ├── lib/api.ts
│       │   ├── utils/numberToWords.ts
│       │   ├── App.tsx
│       │   ├── index.css
│       │   └── main.tsx
│       ├── Dockerfile
│       ├── index.html
│       ├── nginx.conf
│       ├── package.json
│       ├── postcss.config.js
│       ├── tailwind.config.js
│       ├── tsconfig.json
│       └── vite.config.ts
│
├── packages/
│   └── shared/
│       ├── src/index.ts                # Shared Zod schemas, DTOs, numberToIndianWords
│       ├── package.json
│       └── tsconfig.json
│
├── docs/
│   └── TECHNICAL_CASE_STUDY.md         # Full technical architecture & case study
│
├── scripts/
│   ├── doc_sections/                   # Modular sections for generate_docs.py
│   ├── backup.ps1                      # Windows PostgreSQL backup script
│   ├── backup.sh                       # Linux/macOS PostgreSQL backup script
│   ├── generate_docs.py                # Optional Markdown/DOCX generator
│   ├── requirements.txt                # Python dependency for generate_docs.py
│   ├── restore.ps1                     # Windows PostgreSQL restore script
│   └── restore.sh                      # Linux/macOS PostgreSQL restore script
│
├── .dockerignore
├── .env.example
├── .gitignore
├── DEPLOYMENT.md
├── IMPLEMENTATION_PLAN.md              # Historical Phase 1 architectural blueprint
├── PROJECT_CONTEXT.md                  # Historical Phase 2 handoff notes
├── docker-compose.prod.yml
├── docker-compose.yml
├── package-lock.json
└── package.json
```

---

## Installation Instructions

### Prerequisites
- **Node.js**: `v20.x` or newer
- **npm**: `v10.x` or newer (npm workspaces)
- **PostgreSQL 16** (or **Docker Desktop / Docker Engine** to run the included container)

### Steps

1. **Clone the repository**:
   ```bash
   git clone https://github.com/hrishikeshadep24/Suvarna_ERP.git
   cd Suvarna_ERP
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Build the shared workspace package** (required before starting backend/tests):
   ```bash
   npm run build --workspace=@jewellery-erp/shared
   ```

4. **Generate the Prisma client**:
   ```bash
   npx prisma generate --schema=apps/backend/prisma/schema.prisma
   ```

---

## Environment Configuration

Copy `.env.example` to `.env` in the repository root (and `apps/backend/.env` if running commands directly inside `apps/backend`):

```bash
cp .env.example .env
```

Variables defined in [`.env.example`](.env.example):

| Variable | Required | Example / Default | Description |
|---|:---:|---|---|
| `PORT` | Optional | `3000` | Backend HTTP port |
| `NODE_ENV` | Yes | `development` | `development`, `production`, or `test` |
| `DATABASE_URL` | Yes | `postgresql://postgres:postgrespassword@localhost:5432/jewellery_erp?schema=public` | PostgreSQL connection string |
| `SESSION_SECRET` | Yes | *Min 32 chars in production* | Secret key for HMAC-SHA-256 cookie signing |
| `CORS_ORIGIN` | Optional | `http://localhost:5173` | Allowed frontend origin for CORS |
| `PROD_PORT` | Optional | `8080` | Host port exposed by `docker-compose.prod.yml` |

> [!CAUTION]
> When `NODE_ENV=production`, `getSessionSecret()` in `apps/backend/src/common/security/session.util.ts` throws an error and aborts startup if `SESSION_SECRET` is missing or shorter than 32 characters. Never commit `.env` files.

---

## Database Setup & Sample Data

### 1. Start PostgreSQL 16
Using the included development Docker Compose (`docker-compose.yml`, container `jewellery_erp_postgres` on port `5432`):
```bash
npm run db:up
```

### 2. Apply Prisma Migrations
Nine sequential migrations in `apps/backend/prisma/migrations/` build all 23 models:
1. `20260916154225_init_postgres`
2. `20260916160217_phase2_schema`
3. `20260918171500_phase3_sales_billing`
4. `20260918174500_phase3_missing_columns`
5. `20260919103600_phase3_1_shop_refinement`
6. `20260925120000_phase4_1_ledger_foundation`
7. `20260925140000_phase4_3_returns_backend`
8. `20260925150000_phase4_4_refund_and_credit`
9. `20261022170000_phase6_inventory_profitability_retention`

Run migrations:
```bash
npm run db:migrate
```

### 3. Seed Initial Sample Data
Seed the database using `apps/backend/prisma/seed.ts`:
```bash
npm run db:seed
```

This creates (via idempotent `upsert`):
- **Default Users**:
  - Admin: `admin@jewellery.com` / `admin123` (`role: ADMIN`)
  - Staff: `staff@jewellery.com` / `staff123` (`role: STAFF`)
- **Default Shop Settings (`id: 'default'`)**:
  - Shop Name: `Shree Gold & Silver Jewellers`, City: `Mumbai`, State: `Maharashtra` (`27`), `defaultGstRate: 3.00`, `todayGold22kRate: 7250.00`, `todayGold24kRate: 7850.00`, `todaySilverRate: 92.00`
- **11 Jewellery Categories**: `Ring`, `Earrings`, `Necklace`, `Chain`, `Bangle`, `Bracelet`, `Pendant`, `Nose Pin`, `Silver Payal / Anklet`, `Silver Coin / Bar`, `Other Jewellery`.

*(Note: `LoginForm.tsx` pre-fills `admin@jewellery.com` / `admin123` for convenient local development; change seeded passwords before production use.)*

---

## How to Run the Project

### Development Mode
Start both the NestJS backend (`http://localhost:3000`) and Vite React frontend (`http://localhost:5173`):
```bash
npm run dev
```

Or run each workspace separately:
```bash
# Terminal 1: Backend
npm run dev --workspace=apps/backend

# Terminal 2: Frontend
npm run dev --workspace=apps/frontend
```

### Production Build
Build `@jewellery-erp/shared`, `apps/backend`, and `apps/frontend`:
```bash
npm run build
```

---

## Demo Walkthrough

*No screenshot images are currently committed in this repository; follow this walkthrough locally after running `npm run db:up`, `npm run db:migrate`, `npm run db:seed`, and `npm run dev`:*

1. Open `http://localhost:5173` and sign in using the seeded Admin account (`admin@jewellery.com` / `admin123`).
2. **Shop Settings**: Review store details, GST rate, and update daily Gold 24K/22K/18K or Silver rates; verify the top `MetalRateTicker` updates immediately.
3. **Inventory & Operations**: Add a supplier (`SUP-YYYY-NNNN`), inward a tagged ornament (`TAG-YYYY-NNNNN`) with metal/making/stone acquisition costs, and inspect `StockMovement` logs or export inventory valuation CSV.
4. **Sales & Billing**: Select or create a customer, add jewellery line items (or select a tagged inventory item), optionally add an Old Gold Exchange valuation, choose payment mode, create the bill, and preview A4 Tax Invoice / 80mm Thermal Slip print views.
5. **Customers & Ledger**: Open a customer's ledger statement (`DEBIT`/`CREDIT` running balance), test filtering, or export the statement CSV.
6. **Returns & Refunds**: Initiate a return against an invoice, grade item condition, and settle either via Cash/Card/UPI refund or Store Credit.
7. **Dashboard**: Inspect date presets, sales summary, category/metal distributions, profitability margins (after recording an operating expense), retention opportunities, and export the Sales Register CSV.

---

## Testing & Quality Checks

- **Workspace Build (`npm run build`)**: Compiles `apps/backend` (`nest build`), `apps/frontend` (`tsc && vite build`, 1,586 modules), and `@jewellery-erp/shared` (`tsc`).
- **Backend Test Suite**:
  ```bash
  npm test
  ```
  - **Unit & Mocked E2E Tests (26 suites / 224 tests)**: Run without a live database (`src/common/**`, `src/modules/**`, plus mocked `phase3-billing.e2e.spec.ts`, `phase5-analytics.e2e.spec.ts`, `phase6-inventory.e2e.spec.ts`, `phase6-profitability-retention.e2e.spec.ts`).
  - **PostgreSQL Integration Suites (6 suites)**: `phase2-e2e.spec.ts`, `phase4-1-integration.spec.ts`, `phase4-3-returns.spec.ts`, `phase4-4-settlement.spec.ts`, `phase4-6-adjustments.spec.ts`, and `phase4-7-hardening.spec.ts` require a running PostgreSQL 16 instance on `localhost:5432` (`npm run db:up`).
- **Linting**: No ESLint script is configured; TypeScript compiler checks (`tsc`) run during `npm run build`.

---

## Backup & Disaster Recovery

Cross-platform database backup and restore scripts are located in `scripts/`:

- **Backup**:
  ```powershell
  # Windows PowerShell
  .\scripts\backup.ps1
  ```
  ```bash
  # Linux / macOS
  ./scripts/backup.sh
  ```
  Detects running Docker container `jewellery_erp_postgres` (or falls back to host `pg_dump`), writes timestamped dumps to `backups/`, compresses with `gzip` if available, and prunes backups older than 14 days.

- **Restore**:
  ```powershell
  # Windows PowerShell
  .\scripts\restore.ps1 -BackupFile ".\backups\backup_jewellery_erp_YYYY-MM-DD_HHMMSS.sql"
  ```
  ```bash
  # Linux / macOS
  ./scripts/restore.sh backups/backup_jewellery_erp_YYYY-MM-DD_HHMMSS.sql
  ```
  Supports `.sql` and `.sql.gz`, prompts for explicit `'RESTORE'` confirmation (unless `-Force` / `-y` is passed), and restores via Docker or host `psql`. Take a fresh backup before restoring if you need a rollback point.

---

## Docker & Production Deployment

Production orchestration uses `docker-compose.prod.yml` (`suvarna_postgres_prod`, `suvarna_backend_prod`, `suvarna_frontend_prod` on `suvarna_network`):

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for environment setup, migration commands, Nginx reverse proxy configuration, and maintenance steps.

---

## Team & Credits

- **Project Lead & Developers**: [Hrishikesh Adep](https://github.com/hrishikeshadep24), Abhishek Jadhav, Prem Ashtekar, Abhay Gunjal
- **Repository**: [hrishikeshadep24/Suvarna_ERP](https://github.com/hrishikeshadep24/Suvarna_ERP)
- **Domain Focus**: Indian Jewellery Retail ERP Engineering

---

## License

This project is maintained as an academic and industry portfolio project. No formal open-source license is currently specified; all rights remain with the repository authors.
