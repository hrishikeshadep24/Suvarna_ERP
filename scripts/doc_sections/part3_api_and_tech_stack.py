"""
Part 3: Complete API Documentation (Section 6), Complete Technology Stack (Section 7),
and Third-Party Services & API Integrations (Section 8).
"""

CONTENT = r"""# SECTION 6: API Documentation

Every API endpoint documented below exists in the actual codebase, extracted directly from NestJS module controllers in `apps/backend/src/modules/`. No fictitious endpoints have been added.

### 6.1 Authentication Module (`/api/v1/auth`)
| HTTP Method | Route | Purpose | Role Required | Request Body / Params | Expected Response |
|---|---|---|:---:|---|---|
| `POST` | `/api/v1/auth/login` | Authenticates operator, sets HTTP-Only signed cookie | Public | `{ email, password }` | `{ success: true, message: string, data: UserDto }` |
| `POST` | `/api/v1/auth/logout` | Clears `session_id` cookie | Public | None | `{ success: true, message: "Logged out successfully" }` |
| `GET` | `/api/v1/auth/me` | Inspects current authenticated session | Any Authenticated | None (Reads cookie) | `{ success: true, data: UserDto }` |

### 6.2 User Administration Module (`/api/v1/users`)
| HTTP Method | Route | Purpose | Role Required | Request Body / Params | Expected Response |
|---|---|---|:---:|---|---|
| `GET` | `/api/v1/users` | Lists all store personnel accounts | `ADMIN` | None | `{ success: true, data: UserDto[] }` |
| `POST` | `/api/v1/users` | Provisions new cashier or admin account | `ADMIN` | `{ email, name, password, role }` | `{ success: true, message: string, data: UserDto }` |
| `PATCH` | `/api/v1/users/:id/toggle-active` | Toggles staff account active status | `ADMIN` | Param: `id` | `{ success: true, message: string, data: UserDto }` |

### 6.3 Store Settings & Metal Rates Module (`/api/v1/settings`)
| HTTP Method | Route | Purpose | Role Required | Request Body / Params | Expected Response |
|---|---|---|:---:|---|---|
| `GET` | `/api/v1/settings` | Retrieves store branding, tax & metal rates | Authenticated | None | `{ success: true, data: BusinessSettingsDto }` |
| `PUT` | `/api/v1/settings` | Updates shop profile, GST, and daily rates | `ADMIN` | `UpdateBusinessSettingsInput` | `{ success: true, message: string, data: BusinessSettingsDto }` |
| `GET` | `/api/v1/settings/rates` | Fetches active precious metal market rates | Authenticated | None | `{ success: true, data: RatesDto }` |
| `GET` | `/api/v1/settings/rates-history` | Archives historical metal rates by date | Authenticated | None | `{ success: true, data: DailyMetalRateDto[] }` |

### 6.4 Jewellery Category Master Module (`/api/v1/categories`)
| HTTP Method | Route | Purpose | Role Required | Request Body / Params | Expected Response |
|---|---|---|:---:|---|---|
| `GET` | `/api/v1/categories` | Lists categories with optional filters | Authenticated | Query: `activeOnly`, `metalType` | `{ success: true, data: CategoryDto[] }` |
| `GET` | `/api/v1/categories/:id` | Fetches specific category details | Authenticated | Param: `id` | `{ success: true, data: CategoryDto }` |
| `POST` | `/api/v1/categories` | Creates a new jewellery category | `ADMIN` | `CreateCategoryInput` | `{ success: true, message: string, data: CategoryDto }` |
| `PUT` | `/api/v1/categories/:id` | Updates category metadata or GST rate | `ADMIN` | Param: `id`, `UpdateCategoryInput` | `{ success: true, message: string, data: CategoryDto }` |
| `PATCH` | `/api/v1/categories/:id/toggle-status` | Activates or deactivates a category | `ADMIN` | Param: `id` | `{ success: true, message: string, data: CategoryDto }` |

### 6.5 Customer Directory & KYC Module (`/api/v1/customers`)
| HTTP Method | Route | Purpose | Role Required | Request Body / Params | Expected Response |
|---|---|---|:---:|---|---|
| `GET` | `/api/v1/customers` | Searches customers with pagination | Authenticated | Query: `search`, `isActive`, `page`, `limit` | `{ success: true, data: PaginatedResponse<CustomerDto> }` |
| `GET` | `/api/v1/customers/:id` | Retrieves customer profile & balance | Authenticated | Param: `id` | `{ success: true, data: CustomerDto }` |
| `GET` | `/api/v1/customers/:id/ledger` | Retrieves customer running ledger | Authenticated | Param: `id` | `{ success: true, data: CustomerLedgerEntryDto[] }` |
| `POST` | `/api/v1/customers` | Registers new customer with balance | Authenticated | `CreateCustomerInput` | `{ success: true, message: string, data: CustomerDto }` |
| `PUT` | `/api/v1/customers/:id` | Updates customer contact / PAN / GSTIN | Authenticated | Param: `id`, `UpdateCustomerInput` | `{ success: true, message: string, data: CustomerDto }` |
| `PATCH` | `/api/v1/customers/:id/toggle-status` | Toggles customer active status | Authenticated | Param: `id` | `{ success: true, message: string, data: CustomerDto }` |
| `DELETE` | `/api/v1/customers/:id` | Deletes customer (if zero transactions) | `ADMIN` | Param: `id` | `{ success: true, message: string }` |

### 6.6 Counter Sales Billing Engine (`/api/v1/billing`)
| HTTP Method | Route | Purpose | Role Required | Request Body / Params | Expected Response |
|---|---|---|:---:|---|---|
| `POST` | `/api/v1/billing` | Generates a new statutory sales invoice | `ADMIN`, `STAFF` | `CreateSalesInvoiceInput` | `{ success: true, message: string, data: SalesInvoiceDto }` |
| `GET` | `/api/v1/billing` | Lists invoices with date/search filters | `ADMIN`, `STAFF` | Query: `search`, `customerId`, `startDate`, `endDate`, `page`, `limit` | `{ success: true, data: { items: SalesInvoiceDto[], total: number } }` |
| `GET` | `/api/v1/billing/:id` | Fetches complete invoice with items & old gold | `ADMIN`, `STAFF` | Param: `id` | `{ success: true, data: SalesInvoiceDto }` |
| `PUT` | `/api/v1/billing/:id` | Updates bill and creates version snapshot | `ADMIN`, `STAFF` | Param: `id`, `UpdateSalesInvoiceInput` | `{ success: true, message: string, data: SalesInvoiceDto }` |
| `POST` | `/api/v1/billing/:id/invalidate` | Soft-invalidates invoice with audit reason | `ADMIN` | Param: `id`, Body: `{ reason }` | `{ success: true, message: string, data: SalesInvoiceDto }` |
| `POST` | `/api/v1/billing/:id/restore` | Restores invalidated bill to active status | `ADMIN` | Param: `id`, Body: `{ reason }` | `{ success: true, message: string, data: SalesInvoiceDto }` |
| `POST` | `/api/v1/billing/:id/correction-request` | Submits staff correction request | `ADMIN`, `STAFF` | Param: `id`, Body: `{ reason }` | `{ success: true, message: string, data: BillCorrectionRequestDto }` |
| `GET` | `/api/v1/billing/correction-requests` | Lists pending correction requests | `ADMIN` | Query: `status` | `{ success: true, data: BillCorrectionRequestDto[] }` |
| `PATCH` | `/api/v1/billing/correction-requests/:id` | Resolves or rejects correction request | `ADMIN` | Param: `id`, Body: `{ status, resolutionNotes }` | `{ success: true, message: string, data: BillCorrectionRequestDto }` |

### 6.7 Customer Ledger & Statement Module (`/api/v1/customers/:id`)
| HTTP Method | Route | Purpose | Role Required | Request Body / Params | Expected Response |
|---|---|---|:---:|---|---|
| `GET` | `/api/v1/customers/:id/statement` | Fetches authoritative account statement | Authenticated | Param: `id` | `{ success: true, data: CustomerAccountStatementDto }` |
| `GET` | `/api/v1/customers/:id/statement/export` | Downloads RFC 4180 CSV statement | Authenticated | Param: `id`, Query: `startDate`, `endDate` | Binary `text/csv` attachment |
| `POST` | `/api/v1/customers/:id/recalculate-balance` | Audits and reconciles running balance | `ADMIN` | Param: `id` | `{ success: true, message: string, data: { currentBalance, isReconciled } }` |
| `POST` | `/api/v1/customers/:id/adjustments` | Posts manual debit/credit adjustment | `ADMIN` | Param: `id`, Body: `CreateAdjustmentInput` | `{ success: true, message: string, data: CustomerLedgerEntryDto }` |

### 6.8 Jewellery Returns Module (`/api/v1/returns` & `/api/v1/invoices/:id/returnable`)
| HTTP Method | Route | Purpose | Role Required | Request Body / Params | Expected Response |
|---|---|---|:---:|---|---|
| `GET` | `/api/v1/invoices/:id/returnable` | Inspects invoice items eligible for return | `ADMIN`, `STAFF` | Param: `id` | `{ success: true, data: InvoiceReturnableDto }` |
| `POST` | `/api/v1/returns` | Creates return memo with condition audit | `ADMIN`, `STAFF` | `CreateReturnInput` | `{ success: true, message: string, data: ReturnDto }` |
| `GET` | `/api/v1/returns/:id` | Fetches specific return memo details | `ADMIN`, `STAFF` | Param: `id` | `{ success: true, data: ReturnDto }` |
| `GET` | `/api/v1/returns` | Lists returns with status/date filters | `ADMIN`, `STAFF` | Query: `page`, `limit`, `customerId`, `startDate`, `endDate` | `{ success: true, data: PaginatedResponse<ReturnDto> }` |

### 6.9 Refunds & Settlements Module (`/api/v1/returns/:id/refund` & `/credit`)
| HTTP Method | Route | Purpose | Role Required | Request Body / Params | Expected Response |
|---|---|---|:---:|---|---|
| `POST` | `/api/v1/returns/:id/refund` | Issues cash/UPI refund voucher | `ADMIN` | Param: `id`, Body: `ProcessRefundInput` | `{ success: true, message: string, data: RefundDto }` |
| `POST` | `/api/v1/returns/:id/credit` | Settles return as store credit | `ADMIN` | Param: `id`, Body: `SettleCustomerCreditInput` | `{ success: true, message: string, data: ReturnSettlementDto }` |
| `GET` | `/api/v1/returns/:id/settlement` | Fetches return settlement status | `ADMIN`, `STAFF` | Param: `id` | `{ success: true, data: ReturnSettlementDto }` |
| `GET` | `/api/v1/refunds/:id` | Fetches specific refund voucher details | `ADMIN`, `STAFF` | Param: `id` | `{ success: true, data: RefundDto }` |

### 6.10 Inventory & Specific Identification Module (`/api/v1/inventory`)
| HTTP Method | Route | Purpose | Role Required | Request Body / Params | Expected Response |
|---|---|---|:---:|---|---|
| `POST` | `/api/v1/inventory/items` | Inwards new tagged item with cost data | `ADMIN`, `STAFF` | `CreateInventoryItemInput` | `{ success: true, data: InventoryItemDto }` |
| `GET` | `/api/v1/inventory/items` | Lists inventory items by status/metal | `ADMIN`, `STAFF` | Query: `status`, `categoryId`, `metalType`, `page`, `limit` | `{ success: true, data: { items: InventoryItemDto[], total: number } }` |
| `GET` | `/api/v1/inventory/items/by-code/:code` | Barcode lookup at billing counter | `ADMIN`, `STAFF` | Param: `code` | `{ success: true, data: InventoryItemDto }` |
| `POST` | `/api/v1/inventory/adjustments` | Records stock recount, damage, melt | `ADMIN`, `STAFF` | `StockAdjustmentInput` | `{ success: true, data: StockMovementDto }` |
| `GET` | `/api/v1/inventory/summary` | Valuation and aging stock breakdown | `ADMIN`, `STAFF` | Query: `agingThresholdDays` | `{ success: true, data: InventorySummaryDto }` |
| `GET` | `/api/v1/inventory/movements` | Stock movement audit history | `ADMIN`, `STAFF` | Query: `inventoryItemId`, `movementType`, `startDate` | `{ success: true, data: StockMovementDto[] }` |
| `GET` | `/api/v1/inventory/export/valuation` | Exports valuation CSV | `ADMIN`, `STAFF` | Query: `status`, `categoryId` | Binary `text/csv` attachment |
| `POST` | `/api/v1/inventory/suppliers` | Adds new bullion/jewellery supplier | `ADMIN`, `STAFF` | `CreateSupplierInput` | `{ success: true, data: SupplierDto }` |
| `GET` | `/api/v1/inventory/suppliers` | Lists registered suppliers | `ADMIN`, `STAFF` | None | `{ success: true, data: SupplierDto[] }` |

### 6.11 Expenses & Profitability Modules (`/api/v1/expenses` & `/profitability`)
| HTTP Method | Route | Purpose | Role Required | Request Body / Params | Expected Response |
|---|---|---|:---:|---|---|
| `POST` | `/api/v1/expenses` | Records store operating expense | `ADMIN`, `STAFF` | `CreateExpenseInput` | `{ success: true, data: ExpenseDto }` |
| `GET` | `/api/v1/expenses` | Lists operating expenses | `ADMIN`, `STAFF` | Query: `startDate`, `endDate`, `category` | `{ success: true, data: PaginatedResponse<ExpenseDto> }` |
| `GET` | `/api/v1/expenses/summary` | Overhead summary by category | `ADMIN`, `STAFF` | Query: `startDate`, `endDate` | `{ success: true, data: ExpenseSummaryDto }` |
| `GET` | `/api/v1/profitability/summary` | COGS, gross margin, net profit | `ADMIN`, `STAFF` | Query: `startDate`, `endDate` | `{ success: true, data: ProfitabilitySummaryDto }` |
| `GET` | `/api/v1/profitability/categories` | Category-wise margin breakdown | `ADMIN`, `STAFF` | Query: `startDate`, `endDate` | `{ success: true, data: CategoryProfitabilityItemDto[] }` |
| `GET` | `/api/v1/profitability/trends` | Monthly profitability trends | `ADMIN`, `STAFF` | Query: `startDate`, `endDate`, `groupBy` | `{ success: true, data: ProfitabilityTrendsDto }` |

### 6.12 Retention CRM & Business Analytics (`/api/v1/retention` & `/analytics`)
| HTTP Method | Route | Purpose | Role Required | Request Body / Params | Expected Response |
|---|---|---|:---:|---|---|
| `POST` | `/api/v1/retention/follow-up` | Records customer call/outreach log | `ADMIN`, `STAFF` | `CreateFollowUpInput` | `{ success: true, data: CustomerFollowUpDto }` |
| `GET` | `/api/v1/retention/follow-ups` | Lists logged customer follow-ups | `ADMIN`, `STAFF` | Query: `customerId`, `status`, `channel` | `{ success: true, data: PaginatedResponse<CustomerFollowUpDto> }` |
| `GET` | `/api/v1/retention/campaign-performance` | Conversion rates of outreach | `ADMIN`, `STAFF` | Query: `startDate`, `endDate` | `{ success: true, data: ReactivationCampaignMetricsDto }` |
| `GET` | `/api/v1/analytics/summary` | Executive KPI overview cards | `ADMIN`, `STAFF` | Query: `startDate`, `endDate` | `{ success: true, data: SalesAnalyticsSummaryDto }` |
| `GET` | `/api/v1/analytics/categories` | Category volume & revenue shares | `ADMIN`, `STAFF` | Query: `startDate`, `endDate` | `{ success: true, data: CategorySalesAnalyticsDto }` |
| `GET` | `/api/v1/analytics/revenue-trends` | Daily/monthly trend time-series | `ADMIN`, `STAFF` | Query: `startDate`, `endDate`, `groupBy` | `{ success: true, data: RevenueTrendsDto }` |
| `GET` | `/api/v1/analytics/payment-methods` | Tender breakdown (Cash/Card/UPI) | `ADMIN`, `STAFF` | Query: `startDate`, `endDate` | `{ success: true, data: PaymentMethodsAnalyticsDto }` |
| `GET` | `/api/v1/analytics/monthly-performance` | Month-over-month sales growth | `ADMIN`, `STAFF` | Query: `startDate`, `endDate` | `{ success: true, data: MonthlyPerformanceDto }` |
| `GET` | `/api/v1/analytics/customer-retention` | Lapsed customer opportunities | `ADMIN`, `STAFF` | Query: `inactivityThresholdDays` | `{ success: true, data: CustomerRetentionDto }` |
| `GET` | `/api/v1/analytics/action-centre` | Actionable business recommendations | `ADMIN`, `STAFF` | Query: `startDate`, `endDate` | `{ success: true, data: BusinessActionCentreDto }` |
| `GET` | `/api/v1/analytics/export/sales-register` | Downloads Sales Register CSV | `ADMIN`, `STAFF` | Query: `startDate`, `endDate`, `status` | Binary `text/csv` attachment |

---

# SECTION 7: Complete Technology Stack

Below is the verified inventory of all technologies, runtimes, and dependencies utilized across the repository:

### 7.1 Monorepo & Core Runtimes
| Technology | Exact Version | Repository Scope | Purpose & Architectural Justification |
|---|---|---|---|
| **Node.js** | `>=20.x` (`20.12.12`) | Root, Backend, Frontend | Asynchronous JavaScript runtime supporting ESM and modern V8 performance. |
| **npm Workspaces** | `10.x` | Root `package.json` | Monorepo orchestration linking `apps/*` and `packages/*` without external tools like Lerna or Turborepo. |
| **TypeScript** | `5.4.5` | Monorepo-wide | Static typing ensuring end-to-end type safety between database DTOs, API payloads, and frontend UI views. |
| **Concurrently** | `8.2.2` | Root `package.json` | Concurrently spawns NestJS backend watch and Vite frontend dev servers via `npm run dev`. |

### 7.2 Backend Application (`apps/backend`)
| Package Name | Exact Version | Purpose in SUVARNA ERP |
|---|---|---|
| `@nestjs/core` | `10.3.8` | Core IoC container, module wiring, dependency injection |
| `@nestjs/common` | `10.3.8` | Decorators, HTTP status codes, middleware, guards, filters |
| `@nestjs/platform-express` | `10.3.8` | Fast HTTP server adapter hosting REST controllers |
| `@nestjs/config` | `3.2.2` | Global `.env` configuration loader with multi-path resolution |
| `@prisma/client` | `5.14.0` | Type-safe database query engine and transaction runner |
| `prisma` | `5.14.0` | CLI tool for schema modeling, migrations, and database introspection |
| `bcryptjs` | `2.4.3` | Pure JavaScript implementation of bcrypt password hashing |
| `cookie-parser` | `1.4.6` | Middleware extracting HTTP-Only cookies from incoming HTTP headers |
| `zod` | `3.23.8` | Schema declaration and boundary validation library |
| `rxjs` | `7.8.1` | Reactive Extensions library required by NestJS execution pipeline |
| `reflect-metadata` | `0.2.2` | Polyfill for TypeScript experimental decorator metadata |

### 7.3 Frontend Application (`apps/frontend`)
| Package Name | Exact Version | Purpose in SUVARNA ERP |
|---|---|---|
| `react` | `18.3.1` | Declarative component UI engine with Concurrent features |
| `react-dom` | `18.3.1` | Browser DOM renderer for React |
| `vite` | `5.2.11` | Build tool, Rollup bundler, and ES module dev server |
| `@vitejs/plugin-react` | `4.2.1` | Babel-powered Fast Refresh plugin for React under Vite |
| `tailwindcss` | `3.4.3` | Utility-first styling engine, dark theme, and print media CSS |
| `postcss` & `autoprefixer` | `8.4.38` & `10.4.19`| CSS AST transformation and vendor prefix generation |
| `axios` | `1.6.8` | HTTP client with automatic cookie forwarding and JSON serialization |
| `lucide-react` | `0.378.0` | UI iconography suite providing clean vector icons |
| `clsx` & `tailwind-merge` | `2.1.1` & `2.3.0` | Utility for merging conflicting Tailwind CSS classes dynamically |

### 7.4 Shared Monorepo Package (`packages/shared`)
| Package Name | Exact Version | Purpose in SUVARNA ERP |
|---|---|---|
| `@jewellery-erp/shared` | `1.0.0` | Internal workspace package providing shared Zod validation schemas, TypeScript interfaces, DTOs, and the Indian currency converter. |
| `zod` | `3.23.8` | Shared runtime validator ensuring identical validation constraints across backend controllers and frontend forms. |

### 7.5 Testing & Quality Assurance
| Package Name | Exact Version | Purpose in SUVARNA ERP |
|---|---|---|
| `vitest` | `1.6.0` | Vite-native unit and integration test runner with high concurrency |
| `supertest` | `7.0.0` | HTTP assertion library testing NestJS controllers against live endpoints |
| `@nestjs/testing` | `10.3.8` | NestJS test utilities for compiling isolated dependency-injected test modules |

### 7.6 DevOps, Containerization & Infrastructure
| Technology | Version / Base Image | Purpose in SUVARNA ERP |
|---|---|---|
| **Docker Engine** | `>=24.0` | Container runtime engine |
| **Docker Compose** | `Compose V2` | Multi-container composition (`docker-compose.yml`, `docker-compose.prod.yml`) |
| **PostgreSQL** | `16-alpine` | Official Alpine Linux container image for PostgreSQL |
| **Nginx** | `1.25-alpine` | Production reverse proxy, static SPA server, and API gateway |
| **PowerShell** | `7.x` / `5.1` | Automated database backup (`backup.ps1`) and disaster recovery (`restore.ps1`) |
| **Bash** | Standard POSIX | Linux cron-compatible backup (`backup.sh`) and restore (`restore.sh`) |

---

# SECTION 8: Third-Party Services and API Integrations

In accordance with strict verification rules, this section provides an honest audit of external services and integrations.

| Integration Category | Target External Service | Status in SUVARNA ERP | Actual Implementation & Architectural Reality |
|---|---|:---:|---|
| **Online Payment Gateway** | Razorpay, Paytm, Cashfree | **[NOT IMPLEMENTED]** | **Crucial Architectural Distinction**: SUVARNA records monetary tenders (Cash, Card, UPI, Cheque) and card approval slip numbers locally in `PaymentReceipt`. It does **not** make live API calls to Razorpay or Paytm gateways. Counter transactions in retail jewellery stores are settled on physical EDC card swipe machines or store BharatPE/Paytm QR standees. |
| **OAuth / Social Login** | Google, Apple, Microsoft | **[NOT IMPLEMENTED]** | Excluded by design. Enterprise retail accounting prohibits public social login; accounts are strictly provisioned by store administrators. |
| **SMS Gateway** | Twilio, Gupshup, Textlocal | **[PROPOSED ENHANCEMENT]** | Not present in current codebase. Customer receipts are generated via physical A4/thermal printing or exported statements. |
| **WhatsApp Business API** | Meta Graph API / Interakt | **[PROPOSED ENHANCEMENT]** | CRM outreach logs record manual phone calls and store visits. Direct programmatic WhatsApp dispatch is planned for Phase 7. |
| **BIS Hallmarking Portal** | Bureau of Indian Standards (HUID) | **[PARTIALLY IMPLEMENTED]** | Item line items and inventory tags capture HSN 7113, purity karats, and weight; automated sync with the BIS online API is not implemented. |
| **Cloud Object Storage** | AWS S3, Google Cloud Storage | **[NOT IMPLEMENTED]** | The system currently stores all audit snapshots and metadata as JSON text in PostgreSQL. File uploads are not required in the current scope. |
| **Web Analytics & Tracking** | Google Analytics, Mixpanel | **[NOT IMPLEMENTED]** | Excluded for customer privacy compliance. All analytical metrics are computed internally by the `AnalyticsModule` from actual relational transactions. |
| **Reverse Proxy & TLS** | Nginx Alpine | **[IMPLEMENTED AND VERIFIED]** | Nginx reverse-proxies API requests and serves static SPA assets on port 80/8080 (`apps/frontend/nginx.conf`). |
"""
