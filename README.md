# SUVARNA ERP — Jewellery Retail Enterprise Resource Planning System

[![Build & Typecheck](https://img.shields.io/badge/Frontend%20Build-Passing-emerald)](apps/frontend)
[![Backend Tests](https://img.shields.io/badge/Backend%20Tests-301%20Passed%20%2F%2032%20Suites-emerald)](apps/backend)
[![Node Version](https://img.shields.io/badge/Node.js-%3E%3D20.x-blue)](package.json)
[![Database](https://img.shields.io/badge/PostgreSQL-16-blue)](docker-compose.yml)
[![Architecture](https://img.shields.io/badge/Architecture-Modular%20Monolith-orange)](apps/backend/src)
[![License](https://img.shields.io/badge/License-Not%20Specified-lightgrey)](#license)

**SUVARNA ERP** is an enterprise-grade retail and inventory management system designed specifically for independent and small-to-medium retail jewellers across India. It addresses the unique operational, statutory, and accounting challenges of the jewellery trade: daily precious metal price fluctuations, purity karats, stone charges, making charges, old-gold trade-in settlements, Hallmarking/HSN 7113 compliance, 3% GST computation, and specific-identification ornament tracking.

Developed as a full-stack, modular monolith monorepo, SUVARNA balances operational simplicity at the billing counter with rigorous double-entry customer ledgers, specific-cost inventory tracking, and managerial business intelligence.

---

## 📑 Table of Contents

- [Problem Statement & Purpose](#-problem-statement--purpose)
- [Key Features & Capabilities](#-key-features--capabilities)
- [Application Screenshots & Interface](#-application-screenshots--interface)
- [Technology Stack](#-technology-stack)
- [System Architecture](#-system-architecture)
- [Project Directory Structure](#-project-directory-structure)
- [Prerequisites](#-prerequisites)
- [Installation & Local Development](#-installation--local-development)
- [Environment Configuration](#-environment-configuration)
- [Application Modules & Domain Workflows](#-application-modules--domain-workflows)
- [Database Schema & Data Models](#-database-schema--data-models)
- [Testing & Quality Assurance](#-testing--quality-assurance)
- [Docker & Production Deployment](#-docker--production-deployment)
- [Backup & Disaster Recovery](#-backup--disaster-recovery)
- [Security Architecture & Hardening](#-security-architecture--hardening)
- [Current Scope & Future Enhancements](#-current-scope--future-enhancements)
- [Contributing](#-contributing)
- [License](#-license)
- [Project Credits](#-project-credits)

---

## 🎯 Problem Statement & Purpose

Traditional generic retail ERPs fail in jewellery stores because precious metal retail operates on completely different commercial axioms:

1. **Dual Settlement Economics**: Customers frequently exchange unrefined old gold ornaments to partially or fully offset new purchases. Under Indian GST law, GST must be computed on the gross supply value of the new ornament, while old gold is a separate purchase/trade-in credit.
2. **Volatile Intraday Metal Pricing**: Sales calculations depend on fluctuating daily market rates for 24K, 22K, 18K, 14K gold and silver per gram.
3. **Complex Ornament Pricing Anatomy**: An item's final price is not a flat markup; it is dynamically composed of `(Net Weight × Metal Rate) + Making Charges (per gram or fixed) + Stone/Diamond Value - Discounts + 3% GST`.
4. **Specific Identification Costing**: High-value jewellery pieces cannot be tracked via generic FIFO or weighted-average methods; each tagged ornament carries its exact purchase metal rate, making cost, and stone cost.
5. **Customer Relationship Cycles**: Jewellery purchases occur on festival and family milestone cycles (weddings, anniversaries, Dhanteras, Akshaya Tritiya). Identifying lapsed customers and tracking credit ledger balances is critical to cash flow.

SUVARNA ERP delivers a streamlined, single-screen counter billing workflow paired with an enterprise backend that enforces strict financial invariants and eliminates stock discrepancies.

---

## ✨ Key Features & Capabilities

### ✅ Implemented & Fully Verified

- **Indian Statutory Jewellery Billing**:
  - Itemized calculation: Gross weight, stone weight/carat, net weight, metal rate per gram, stone charges, wastage, and making charges (`PER_GRAM` or `FIXED`).
  - Automatic 3% GST computation split into 1.5% CGST + 1.5% SGST (or 3% IGST for interstate supplies) under HSN Code 7113.
  - Multi-version invoice editing with immutable change-audit snapshots (`SalesInvoiceHistory`).
  - Strict invoice cancellation/invalidation workflow requiring audit reasons.
- **Old Gold Trade-In Integration**:
  - Capture old gold description, gross weight, melting/dust deduction, net fine weight, purity percentage, and valuation rate.
  - Indian GST compliance: Old gold deduction is applied to the monetary payable settlement without eroding the statutory GST tax base.
  - Automatic dual ledger posting: Debit `SALE` for the invoice total; Credit `PAYMENT` referencing the trade-in allowance.
- **Dual Layout Invoice Printing**:
  - **A4 Statutory Tax Invoice**: Standard layout with store GSTIN, PAN, bank IFSC details, customer identifiers, itemized purity/weight breakup, making charge summary, old gold particulars, Indian currency in words, and terms.
  - **80mm POS Thermal Slip**: Compact receipt format optimized for thermal receipt printers.
  - High-contrast print CSS isolation via `@media print`.
- **Customer Directory & Running Ledgers**:
  - Detailed profiles with PAN and Aadhaar tracking for high-value transactions (> ₹2,00,000 PMLA compliance).
  - Chronological customer statement ledger with explicit `DEBIT` / `CREDIT` entries and running balances.
  - Payment collection entry across Cash, Card, UPI, Bank Transfer, and Cheque.
- **Inventory & Tagged Ornament Tracking**:
  - Item-level barcode/tag generation (e.g. `TAG-2026-0001`) with Specific Identification Costing.
  - Real-time stock status tracking (`IN_STOCK`, `SOLD`, `RETURNED`, `DAMAGED`, `MELTED`).
  - Stock movements audit ledger capturing every physical inward, outward, return, exchange, or manual adjustment with weight delta.
- **Returns, Refunds & Customer Credits**:
  - Itemized return memo generation linked to original invoices with physical condition assessment (`INTACT`, `DAMAGED`, `ALTERED`, `SCRAP`).
  - Mutually exclusive settlement pathways: Immediate cash/UPI/card refund or store credit posting to the customer ledger.
- **Operating Expenses & Cost of Goods Sold (COGS)**:
  - Specific identification COGS calculated when tagged ornaments are sold.
  - Store operational expense tracking across categories (Rent, Salaries, Electricity, Maintenance, Security).
  - Accurate Gross Margin and Net Operating Profit determination.
- **Business Intelligence & Customer Retention**:
  - Date-preset analytics (Today, Yesterday, Last 7 Days, This Month, Custom Range).
  - Category and metal revenue distributions.
  - Customer retention metrics: average repeat interval, lapsed customer identification, and customer follow-up recording.
- **Safe CSV Data Exports**:
  - RFC 4180 compliant CSV generation for Sales Register, Customer Ledger Statements, and Inventory Valuations.
  - Built-in protection against **CWE-1236 CSV Formula Injection** by neutralizing trigger characters (`=`, `+`, `-`, `@`, `\t`, `\r`).
- **Security & Authentication**:
  - Cryptographic session authentication using HMAC-SHA-256 tokens with expiration timestamps.
  - Constant-time signature comparison using `crypto.timingSafeEqual` against timing side-channel attacks.
  - Role-Based Access Control (`ADMIN` vs `STAFF`) with staff read-only restrictions on shop settings.
- **Automated Backup & Disaster Recovery**:
  - Native PowerShell (`.ps1`) and Bash (`.sh`) backup scripts with container detection, non-zero exit checks, and 14-day retention rotation.

---

## 📸 Application Screenshots & Interface

> *Screenshots can be placed in `docs/screenshots/` and referenced here to showcase the system UI in portfolio views.*

| View / Workflow | Description | Placeholder / Asset |
|---|---|:---:|
| **Business Overview Dashboard** | Real-time sales velocity, KPI metrics, live precious metal tickers, and sales trends | `docs/screenshots/dashboard.png` |
| **Sales & Counter Billing** | Customer autocomplete, line items, making charges, and Old Gold Trade-In deduction | `docs/screenshots/billing.png` |
| **Statutory A4 Tax Invoice** | Print layout with HSN 7113, 3% GST split, Old Gold credit, and amount in Indian words | `docs/screenshots/invoice_a4.png` |
| **Inventory & Operations** | Tagged item grid, Specific Identification Costing, inwarding, and supplier management | `docs/screenshots/inventory.png` |
| **Customer Ledger (Khata)** | Running customer account balance with chronological debit/credit statement export | `docs/screenshots/ledger.png` |
| **Jewellery Returns & Refunds** | Item condition grading (Intact/Scrap), store credit, and cash/UPI refund settlements | `docs/screenshots/returns.png` |

---

### Frontend Application
| Technology | Version | Purpose |
|---|---|---|
| **React** | 18.3.1 | Core UI library for component-driven interfaces |
| **TypeScript** | 5.4.5 | Type safety, DTO synchronization, interface integrity |
| **Vite** | 5.2.11 | High-performance build tool and dev server |
| **Tailwind CSS** | 3.4.3 | Utility-first responsive styling and dark navy theme |
| **Lucide React** | 0.378.0 | Consistent iconography |
| **Axios** | 1.6.8 | Promise-based HTTP client with credential interceptors |

### Backend Service
| Technology | Version | Purpose |
|---|---|---|
| **NestJS** | 10.3.8 | Enterprise progressive Node.js framework (Modular Architecture) |
| **Prisma ORM** | 5.14.0 | Next-generation database ORM and type-safe query builder |
| **PostgreSQL** | 16-alpine | ACID-compliant relational database |
| **bcryptjs** | 2.4.3 | Password hashing for staff and administrator accounts |
| **Zod** | 3.23.8 | Runtime schema validation across boundary DTOs |
| **Cookie-Parser**| 1.4.6 | HTTP-only session cookie management |

### Shared Package & Tooling
| Technology | Version | Purpose |
|---|---|---|
| **@jewellery-erp/shared**| 1.0.0 | Internal workspace package sharing DTOs and Zod schemas |
| **Vitest** | 1.6.0 | Unit, integration, and E2E testing framework |
| **Supertest** | 7.0.0 | HTTP assertions for NestJS controller/E2E testing |
| **Docker & Compose** | Compose v2 | Containerized local database and multi-stage production images |
| **Nginx** | 1.25-alpine | Reverse proxy, static SPA delivery, and API gateway |

---

## 🏛 System Architecture

SUVARNA ERP is structured as a **Modular Monolith** organized within npm workspaces. The architecture enforces separation of concerns across presentation, business logic, data persistence, and shared validation schemas.

### Architecture Diagram

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer (Browser)"]
        UI["React 18 SPA (Vite)"]
        PrintView["Print Engine (A4 & 80mm)"]
        CSVExport["CSV Export Trigger"]
    end

    subgraph GatewayLayer ["Reverse Proxy & Gateway"]
        Nginx["Nginx Alpine (Port 80)"]
    end

    subgraph BackendLayer ["Backend Application (NestJS :3000)"]
        AuthModule["Auth & Session Guard (HMAC-SHA-256)"]
        BillingModule["Billing & GST Calculator"]
        LedgerModule["Customer Ledger Module"]
        InventoryModule["Inventory & Tagging Module"]
        ReturnsModule["Returns & Refunds Module"]
        AnalyticsModule["Analytics & BI Module"]
        ExpensesModule["Expense & Profitability Module"]
        RetentionModule["Customer Retention & CRM"]
    end

    subgraph SharedLayer ["Shared Workspace (@jewellery-erp/shared)"]
        Schemas["Zod Validation Schemas"]
        DTOs["TypeScript DTO Interfaces"]
        Helpers["Number to Indian Words Helper"]
    end

    subgraph DataLayer ["Data & Storage Layer"]
        Prisma["Prisma ORM Client"]
        Postgres[("PostgreSQL 16 Engine")]
        Backups["Automated Backups (.sql.gz)"]
    end

    UI -->|"HTTP Requests"| Nginx
    Nginx -->|"/api/v1/*"| BackendLayer
    Nginx -->|"Static Assets"| UI

    UI -.->|"Imports Types & Schemas"| SharedLayer
    BackendLayer -.->|"Imports Types & Schemas"| SharedLayer

    AuthModule --> BillingModule & LedgerModule & InventoryModule & AnalyticsModule
    BillingModule --> Prisma
    LedgerModule --> Prisma
    InventoryModule --> Prisma
    ReturnsModule --> Prisma
    AnalyticsModule --> Prisma
    ExpensesModule --> Prisma
    RetentionModule --> Prisma

    Prisma --> Postgres
    Postgres -->|"Nightly pg_dump"| Backups
```

### Data & Request Flow
1. **Client Request**: The React SPA issues API calls via Axios with `credentials: 'include'`.
2. **Session Verification**: The NestJS `AuthGuard` extracts the `suvarna_session` cookie, verifies the HMAC-SHA-256 signature using `crypto.timingSafeEqual`, checks expiration, and attaches the authenticated user profile.
3. **Input Validation**: Controllers validate payload shapes against shared Zod schemas from `@jewellery-erp/shared`.
4. **Transaction Atomicity**: Services execute business operations within `prisma.$transaction` blocks to ensure mutual consistency (e.g. creating a sales invoice, decrementing stock items, generating a payment receipt, and appending a customer ledger entry occur atomically).
5. **Audit Trail**: Any significant update (invoice revision, stock adjustment) records an immutable snapshot or audit log.

---

## 📂 Project Directory Structure

```text
Suvarna_ERP/
├── apps/
│   ├── backend/                        # NestJS Application
│   │   ├── prisma/
│   │   │   ├── migrations/             # 9 sequential PostgreSQL migrations
│   │   │   ├── schema.prisma           # Complete relational schema (23 models)
│   │   │   └── seed.ts                 # Database seeding script
│   │   ├── src/
│   │   │   ├── common/                 # Guards, security utils, CSV serializers
│   │   │   ├── modules/
│   │   │   │   ├── analytics/          # Sales metrics, trend charts, CSV exports
│   │   │   │   ├── auth/               # Credentials, bcrypt, session signing
│   │   │   │   ├── billing/            # Invoices, GST calculations, old gold
│   │   │   │   ├── categories/         # Metal purities and category masters
│   │   │   │   ├── customers/          # Directory, balances, tax IDs
│   │   │   │   ├── expenses/           # Operational overhead tracking
│   │   │   │   ├── inventory/          # Specific item tags, inwarding, stock
│   │   │   │   ├── ledger/             # Customer statements, debit/credit entries
│   │   │   │   ├── profitability/      # COGS, gross & net margins
│   │   │   │   ├── refunds/            # Cash, UPI, and bank refund execution
│   │   │   │   ├── retention/          # CRM follow-ups, visit cycles
│   │   │   │   ├── returns/            # Return memos, physical condition audit
│   │   │   │   └── settings/           # Daily gold/silver rates, shop profile
│   │   │   ├── app.module.ts           # Root NestJS module wiring
│   │   │   ├── main.ts                 # Entrypoint, CORS, cookie parser, port
│   │   │   └── prisma.service.ts       # Database lifecycle management
│   │   ├── Dockerfile                  # Multi-stage production build (Node 20 Alpine)
│   │   └── package.json
│   │
│   └── frontend/                       # React 18 + Vite SPA
│       ├── public/                     # Static icons and assets
│       ├── src/
│       │   ├── components/             # Views, modal dialogs, navigation
│       │   │   ├── BillingView.tsx     # Billing counter, invoice printing
│       │   │   ├── CustomerLedgerModal.tsx # Running ledger statement
│       │   │   ├── CustomersView.tsx   # Customer management
│       │   │   ├── DashboardView.tsx   # BI overview, trend charts, export
│       │   │   ├── InventoryView.tsx   # Inventory grid, stock operations
│       │   │   ├── Layout.tsx          # App header, metal ticker, footer
│       │   │   ├── LoginForm.tsx       # Auth login interface
│       │   │   ├── ReturnsView.tsx     # Returns & settlements
│       │   │   └── SettingsView.tsx    # Metal rates & shop config
│       │   ├── context/                # AuthContext provider
│       │   ├── lib/api.ts              # Axios client instance
│       │   ├── utils/numberToWords.ts  # Indian numbering currency converter
│       │   ├── App.tsx                 # Root layout and view switcher
│       │   ├── index.css               # Tailwind CSS & @media print styles
│       │   └── main.tsx                # React DOM mount
│       ├── Dockerfile                  # Production Nginx container
│       ├── nginx.conf                  # Nginx proxy and routing config
│       └── package.json
│
├── packages/
│   └── shared/                         # Internal Shared Library
│       ├── src/
│       │   └── index.ts                # Shared DTOs, Zod schemas, constants
│       ├── tsconfig.json
│       └── package.json
│
├── scripts/                            # Operational Runbooks
│   ├── backup.ps1                      # Windows PowerShell automated backup
│   ├── backup.sh                       # Linux Bash automated backup
│   ├── restore.ps1                     # Windows PowerShell disaster restore
│   └── restore.sh                      # Linux Bash disaster restore
│
├── .dockerignore                       # Docker build exclusion rules
├── .env.example                        # Template environment variables
├── .gitignore                          # Git repository ignore rules
├── DEPLOYMENT.md                       # Comprehensive production deployment guide
├── docker-compose.yml                  # Development PostgreSQL container
├── docker-compose.prod.yml             # Full-stack production compose definition
├── package.json                        # Monorepo workspaces manifest
└── README.md                           # Master project documentation
```

---

## 📋 Prerequisites

Before setting up SUVARNA ERP locally, ensure your environment meets the following specifications:

- **Node.js**: `v20.x` or higher (LTS recommended)
- **npm**: `v10.x` or higher (configured for npm workspaces)
- **PostgreSQL**: Version `16.x` (or Docker Desktop to run the provided PostgreSQL container)
- **Docker & Docker Compose**: Docker Engine `v24.x+` (required for containerized setup and backups)
- **Operating System**: Windows 10/11, Ubuntu 22.04 LTS+, or macOS 13+

---

## 🚀 Installation & Local Development

### 1. Clone the Repository
```bash
git clone https://github.com/hrishikeshadep24/Suvarna_ERP.git
cd Suvarna_ERP
```

### 2. Install Workspace Dependencies
Install dependencies across the entire monorepo from the root directory:
```bash
npm install
```

### 3. Build the Shared Package
Compile the shared validation and DTO package so both backend and frontend can consume it:
```bash
npm run build --workspace=@jewellery-erp/shared
```

### 4. Configure Environment Variables
Copy the template configuration file:
```bash
cp .env.example .env
```
*(Review and customize values if your local PostgreSQL credentials differ from the defaults).*

### 5. Start Local PostgreSQL Database
You can spin up a localized PostgreSQL 16 container using the development Docker Compose:
```bash
npm run db:up
# Or: docker compose up -d
```

### 6. Run Database Migrations & Seed Initial Data
Execute Prisma migrations to establish the database schema and seed standard jewellery categories and default admin credentials:
```bash
npm run db:migrate
npm run db:seed
```

### 7. Launch Development Servers
Run both backend and frontend concurrently in development watch mode:
```bash
npm run dev
```

Alternatively, run each workspace in separate terminal windows:
```bash
# Terminal 1: NestJS Backend (http://localhost:3000)
npm run dev --workspace=backend

# Terminal 2: React Frontend (http://localhost:5173)
npm run dev --workspace=frontend
```

### 8. Access the Application
- Open browser: `http://localhost:5173`
- Default Administrator Credentials:
  - **Email**: `admin@jewellery.com`
  - **Password**: `admin123`

---

## ⚙️ Environment Configuration

The application reads configuration parameters from root `.env` or container environment variables.

| Variable Name | Required | Default Value | Description |
|---|:---:|---|---|
| `PORT` | Optional | `3000` | Port for the NestJS backend HTTP server |
| `NODE_ENV` | Yes | `development` | Environment mode (`development`, `production`, `test`) |
| `DATABASE_URL` | Yes | *See placeholder* | PostgreSQL connection string with schema parameter |
| `SESSION_SECRET`| Yes | *Min 32 characters* | Cryptographic secret for signing HMAC-SHA-256 session cookies |
| `CORS_ORIGIN` | Optional | `http://localhost:5173` | Allowed origin header for frontend API requests |
| `PROD_PORT` | Optional | `8080` | Host port mapped to Nginx container in `docker-compose.prod.yml` |

```bash
# Example .env configuration
PORT=3000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:postgrespassword@localhost:5432/jewellery_erp?schema=public"
SESSION_SECRET="suvarna_development_secret_key_minimum_32_characters_long_2026"
CORS_ORIGIN="http://localhost:5173"
```

> [!CAUTION]
> In `NODE_ENV=production`, the application validates that `SESSION_SECRET` is at least 32 characters long. If an insecure or default secret is detected, startup aborts immediately. Never commit real `.env` files to source control.

---

## 📦 Application Modules & Domain Workflows

```mermaid
graph LR
    subgraph CounterOps ["1. Counter Operations"]
        A["Select/Create Customer"] --> B["Select Category & Daily Rate"]
        B --> C["Enter Gross/Net Weights & Stones"]
        C --> D["Calculate Making Charges & 3% GST"]
        D --> E{"Old Gold Trade-In?"}
        E -- Yes --> F["Deduct Trade-In Value"]
        E -- No --> G["Net Monetary Payable"]
        F --> G
    end

    subgraph Settlement ["2. Settlement & Ledgers"]
        G --> H["Record Payment (Cash/UPI/Card)"]
        H --> I["Post Debit & Credit Ledger Entries"]
        I --> J["Print A4 or 80mm Invoice"]
    end

    subgraph Inventory ["3. Inventory Lifecycle"]
        K["Inward Tagged Item"] --> L["Stock IN_STOCK"]
        L -->|"Sold via Invoice"| M["Stock SOLD + Record COGS"]
        M -->|"Customer Return"| N["Stock RETURNED + Condition Audit"]
    end
```

### 1. Sales Billing & Pricing Engine
- **Gross vs Net Weight**: Calculates net fine weight automatically by deducting stone weight from gross weight.
- **Making Charges**: Supports per-gram rates (`grossWeight × makingRate`) or fixed making fees.
- **Tax Base Integrity**: Under Indian GST law, making charges and precious metal value form a composite supply subject to 3% GST (1.5% CGST + 1.5% SGST).
- **Old Gold Deductions**: Evaluates old ornaments (`grossWeight - meltingDeduction = fineWeight × purityRate`). Value is subtracted as a settlement tender, not as a discount on supply value.

### 2. Customer Ledger (Khata) Management
- **Explicit Double-Entry Semantics**: Every invoice posts a `SALE` debit. Every cash/UPI payment posts a `PAYMENT` credit. Every old-gold trade-in posts an `OLD_GOLD` credit.
- **Credit Invariant**: `New Running Balance = Previous Balance + Debit - Credit`.
- **Statement Export**: Download customer account statements to CSV for verification.

### 3. Inventory & Specific Identification Costing
- **Tagged Barcodes**: Each item (ring, necklace, bangle) receives a distinct identifier.
- **Acquisition Cost Tracking**: Preserves purchase metal rate, karigar making charge, and stone cost.
- **Stock Movement Log**: Tracks every stock movement with timestamp, operator ID, and weight delta.

### 4. Returns, Exchanges & Refunds
- **Condition Grading**: Inspects returns as `INTACT`, `DAMAGED`, `ALTERED`, or `SCRAP`.
- **Financial Treatment**: Restores stock inventory, issues store credit or cash/bank refund, and reverses COGS margins without duplicate postings.

### 5. Business Intelligence & Retention CRM
- **Sales Insights**: Tracks daily and monthly sales velocity, average bill size, and category shares.
- **Retention Tracking**: Classifies customers into active vs lapsed tiers and schedules re-engagement calls.

---

## 🗄 Database Schema & Data Models

The relational database is modeled in PostgreSQL using Prisma ORM. Below is an Entity-Relationship diagram highlighting the primary operational models and foreign key associations:

```mermaid
erDiagram
    User ||--o{ SalesInvoice : "creates"
    User ||--o{ StockMovement : "performs"
    User ||--o{ Expense : "records"
    Customer ||--o{ SalesInvoice : "purchases"
    Customer ||--o{ CustomerLedgerEntry : "owns ledger"
    Customer ||--o{ PaymentReceipt : "makes"
    Customer ||--o{ Return : "initiates"

    SalesInvoice ||--|{ SalesInvoiceItem : "contains"
    SalesInvoice ||--o{ OldGoldExchangeItem : "includes trade-in"
    SalesInvoice ||--o{ PaymentReceipt : "settled by"
    SalesInvoice ||--o{ SalesInvoiceHistory : "audit versions"
    SalesInvoice ||--o{ Return : "returned in"

    Category ||--o{ SalesInvoiceItem : "classifies"
    Category ||--o{ InventoryItem : "categorizes"

    InventoryItem ||--o{ SalesInvoiceItem : "fulfilled by"
    InventoryItem ||--o{ StockMovement : "tracks"
    Supplier ||--o{ InventoryItem : "supplies"

    Return ||--|{ ReturnItem : "contains"
    Return ||--o| Refund : "settled with refund"
    ReturnItem }o--|| SalesInvoiceItem : "references"
```

### Database Migration History
All schema changes are tracked via Prisma migrations in `apps/backend/prisma/migrations/`:
1. `20260916154225_init_postgresql`: Core User, Customer, and Category entities.
2. `20260916160217_phase2_schema`: Daily metal rates and business profile models.
3. `20260918171500_phase3_sales_invoice_engine`: Invoices, line items, versioning, and history.
4. `20260918174500_phase3_missing_models`: Invoice audit logs and correction requests.
5. `20260919103600_phase3_1_shop_rates_audit`: Extended daily metal rate history.
6. `20260925120000_phase4_1_ledger_schema`: Customer running ledger entries and balance tracking.
7. `20260925140000_phase4_3_returns_schema`: Return memos and item-level physical condition audits.
8. `20260925150000_phase4_4_refunds_schema`: Monetary refund records and settlements.
9. `20261022170000_phase6_inventory_profitability_retention`: Inventory items, suppliers, stock movements, expenses, customer follow-ups, and old gold exchange items.

---

## 🧪 Testing & Quality Assurance

SUVARNA ERP maintains comprehensive test coverage across unit calculation logic, security utilities, controller endpoints, and full PostgreSQL integration workflows.

### Running Backend Tests
```bash
# Run the entire backend test suite
npm run test --workspace=backend
```

### Verified Test Suite Breakdown (32 Test Files, 301 Tests)
| Test Category | Test File(s) | Passing Tests | Verification Focus |
|---|---|:---:|---|
| **Billing & Calculations** | `billing.calculator.spec.ts`<br>`billing.service.spec.ts` | 33 | GST math, making charges, weight arithmetic, Old Gold credit |
| **Ledger & Accounting** | `ledger.service.spec.ts`<br>`ledger.controller.spec.ts` | 26 | Running balances, debit/credit parity, duplicate prevention |
| **Returns & Refunds** | `returns.service.spec.ts`<br>`refunds.service.spec.ts` | 37 | Condition grading, settlement mutual exclusivity |
| **Inventory & Movements** | `inventory.service.spec.ts` | 7 | Specific identification costing, stock inward/outward |
| **Profitability & COGS** | `profitability.service.spec.ts` | 6 | Margin deduction on return, net profit formulas |
| **Analytics & Retention** | `analytics.service.spec.ts`<br>`retention.service.spec.ts` | 29 | Date filtering, repeat purchase cycles, RFM metrics |
| **Security & Utilities** | `session.security.spec.ts`<br>`csv.util.spec.ts`<br>`numberToWords.spec.ts` | 21 | HMAC tokens, CWE-1236 injection defense, Indian numbers |
| **Other Core Modules** | Auth, Categories, Expenses, Settings | 23 | Authentication, category management, shop configuration |
| **End-to-End System Tests** | `phase2-e2e.spec.ts`<br>`phase3-billing.e2e.spec.ts`<br>`phase4-*.spec.ts`<br>`phase5-analytics.e2e.spec.ts`<br>`phase6-*.spec.ts` | 119 | Multi-module transactional flows on PostgreSQL |
| **Total** | **32 Test Suites** | **301 Passed** | **100% Pass Rate** |

### Running Frontend Typechecks & Production Build
```bash
npm run build --workspace=frontend
```
*Executes `tsc` (TypeScript compiler) followed by `vite build`. Transforms 1,586 modules with zero errors.*

---

## 🐳 Docker & Production Deployment

SUVARNA ERP provides container configurations for both development and production.

### Development Docker (PostgreSQL Only)
```bash
docker compose up -d
```
Starts PostgreSQL 16 on port `5432` with volume persistence in `pgdata`.

### Production Multi-Stage Deployment
The production architecture packages the backend into an unprivileged Node 20 container and the frontend into an Nginx reverse proxy container:

```bash
# Build and start all production services
docker compose -f docker-compose.prod.yml up -d --build

# Verify running container health
docker compose -f docker-compose.prod.yml ps
```

The production deployment runs three isolated services:
1. `suvarna_postgres_prod`: PostgreSQL 16 with internal network access.
2. `suvarna_backend_prod`: NestJS application running as non-root user `node` on port 3000.
3. `suvarna_frontend_prod`: Nginx server delivering static SPA assets and proxying `/api/` traffic to the backend.

For step-by-step production guides, SSL termination, and maintenance runbooks, consult [DEPLOYMENT.md](DEPLOYMENT.md).

---

## 💾 Backup & Disaster Recovery

The system includes automated, cross-platform backup and restore scripts located in `scripts/`:

### Creating a Database Backup
```powershell
# Windows PowerShell
.\scripts\backup.ps1

# Linux / macOS Bash
./scripts/backup.sh
```
- **Detection**: Automatically identifies whether PostgreSQL is running inside the Docker container (`jewellery_erp_postgres`) or natively via `pg_dump`.
- **Retention**: Applies a rolling 14-day retention policy, pruning dumps older than 14 days.
- **Output**: Saves compressed SQL dumps to `backups/backup_jewellery_erp_YYYY-MM-DD_HHMMSS.sql`.

### Restoring from Backup
```powershell
# Windows PowerShell
.\scripts\restore.ps1 -BackupFile "backups\backup_jewellery_erp_YYYY-MM-DD_HHMMSS.sql"

# Linux / macOS Bash
./scripts/restore.sh backups/backup_jewellery_erp_YYYY-MM-DD_HHMMSS.sql
```
- **Pre-Restore Safety Check**: Automatically generates a safety backup of the active database before applying the target restore file.

---

## 🔒 Security Architecture & Hardening

1. **HMAC-SHA-256 Session Signing**:
   - Authentication tokens are cryptographically signed using SHA-256 HMAC and verified using `crypto.timingSafeEqual`.
   - Protects against session tampering and timing side-channel attacks.
2. **CWE-1236 CSV Formula Injection Defense**:
   - All spreadsheet exports sanitize cell values starting with `=`, `+`, `-`, `@`, `\t`, or `\r`.
   - Prevents malicious command execution when opening exports in Microsoft Excel or Google Sheets.
3. **Least-Privilege Execution**:
   - The production backend container runs as an unprivileged user (`USER node`, UID 1000).
4. **Relational Ledger Immutability**:
   - Financial ledger entries cannot be updated or deleted. Corrections require offsetting adjustment records.
5. **Role-Based Access Control**:
   - Critical configuration changes (daily metal rates, store settings, user accounts) require `ADMIN` role privileges.

---

## 📌 Current Scope & Future Enhancements

### Implemented Scope
- Single-store retail jewellery billing, old gold trade-in, GST invoicing, customer ledgers, specific-item inventory tagging, return memos, profitability, and customer retention.

### Current Architectural Boundaries
- **Single Currency / Tax Regime**: Tailored specifically for Indian Rupees (`INR`) and Indian GST (CGST/SGST/IGST). Multi-currency or international tax schemes are not included.
- **Single Store Instance**: Designed for single-location jewellers or modular branch instances rather than multi-warehouse global distribution chains.
- **Hallmarking / HUID Integration**: HUID numbers and gross/net weights are captured in line items; direct automated API sync with the Bureau of Indian Standards (BIS) portal is not implemented.

### Planned Enhancements
- [ ] Integration with SMS/WhatsApp gateways for automatic digital bill dispatch.
- [ ] Barcode / QR code generation and thermal label printing directly onto jewellery tags.
- [ ] Multi-branch inventory transfer and central consolidated warehouse tracking.
- [ ] Karigar (goldsmith) job-work order tracking and raw gold wastage reconciliation.

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome.

1. Fork the repository.
2. Create a dedicated feature branch:
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. Commit your changes following standard semantic messages:
   ```bash
   git commit -m "feat: add thermal barcode tag generator"
   ```
4. Verify backend tests and frontend builds pass cleanly:
   ```bash
   npm run test --workspace=backend
   npm run build --workspace=frontend
   ```
5. Push to the branch and submit a Pull Request.

---

## 📄 License

This project is currently maintained as an academic and professional industry portfolio project. A formal open-source license has not yet been specified. All rights are reserved by the repository owner.

---

## 👨‍💻 Project Credits

- **Project Lead & Developers**: Hrishikesh Adep, ABhishek Jadhav, Prem Ashtekar, Abhay Gunjal
- **Repository**: [hrishikeshadep24/Suvarna_ERP](https://github.com/hrishikeshadep24/Suvarna_ERP)
- **Domain Focus**: Jewellery Retail & Wholesale ERP Engineering
