"""
Part 2: Complete Frontend Architecture (Section 3), Complete Backend Architecture (Section 4),
and Complete Database Architecture (Section 5).
"""

CONTENT = r"""# SECTION 3: Complete Frontend Architecture

### 3.1 Frontend Technology Stack Inventory
The SUVARNA ERP frontend is architected as a high-performance Single Page Application (SPA) optimized for fast-paced retail counter workflows.

| Technology / Library | Version | Role in SUVARNA ERP | Technical Justification |
|---|---|---|---|
| **React** | `18.3.1` | Core Component View Library | Concurrent rendering, declarative state management, virtual DOM efficiency. |
| **TypeScript** | `5.4.5` | Static Type System | Strict compile-time typing, shared DTO synchronization with backend. |
| **Vite** | `5.2.11` | Build Tool & Dev Server | Lightning-fast Hot Module Replacement (HMR), optimized Rollup tree-shaking. |
| **Tailwind CSS** | `3.4.3` | Utility-First CSS Framework | Rapid responsive UI construction, custom dark-navy theme, print CSS isolation. |
| **Lucide React** | `0.378.0` | Iconography Suite | Lightweight SVG icons with consistent stroke widths and minimal bundle weight. |
| **Axios** | `1.6.8` | HTTP Client Library | Promise-based AJAX requests, automatic credentials handling (`withCredentials: true`). |
| **clsx & tailwind-merge** | `2.1.1` & `2.3.0` | Dynamic Class Composition | Conflict-free conditional Tailwind class merging. |

### 3.2 Frontend Directory Structure
```text
apps/frontend/
├── public/                       # Static public assets (favicons, manifest)
├── src/
│   ├── components/               # View screens and specialized modal dialogs
│   │   ├── AdjustStockModal.tsx       # Stock adjustment modal (recounts, scrap)
│   │   ├── BillingView.tsx            # Main counter billing & invoice print engine (148 KB)
│   │   ├── CategoriesView.tsx         # Category master & purity rates
│   │   ├── CreateAdjustmentModal.tsx  # Customer ledger debit/credit adjustments
│   │   ├── CreateExpenseModal.tsx     # Operating overhead recording
│   │   ├── CreateReturnModal.tsx      # Return memo creation & condition audit
│   │   ├── CustomerLedgerModal.tsx    # Running statement & khata history (42 KB)
│   │   ├── CustomersView.tsx          # Customer directory & KYC
│   │   ├── DashboardView.tsx          # BI dashboard, KPI charts, sales trends (82 KB)
│   │   ├── InventoryView.tsx          # Tagged item inventory, movements, suppliers (40 KB)
│   │   ├── InwardItemModal.tsx        # New tagged ornament inwarding dialog
│   │   ├── Layout.tsx                 # Header, metal rate ticker, navigation bar
│   │   ├── LoginForm.tsx              # Session authentication screen
│   │   ├── MetalRateTicker.tsx        # Real-time gold/silver price ticker
│   │   ├── ProcessRefundModal.tsx     # Monetary refund processing
│   │   ├── RecordFollowUpModal.tsx    # CRM customer re-engagement logging
│   │   ├── ReturnDetailsModal.tsx     # Return memo inspector & settlement status
│   │   ├── ReturnsView.tsx            # Return memos list & filtering
│   │   ├── SettingsView.tsx           # Store profile & daily metal rates
│   │   └── SettleCreditModal.tsx      # Store credit settlement confirmation
│   ├── context/
│   │   └── AuthContext.tsx            # Global user authentication provider
│   ├── lib/
│   │   └── api.ts                     # Pre-configured Axios instance
│   ├── utils/
│   │   └── numberToWords.ts           # Indian numbering system currency converter
│   ├── App.tsx                        # Master view router & session gatekeeper
│   ├── index.css                      # Tailwind imports & @media print styles
│   └── main.tsx                       # React DOM root entrypoint
├── Dockerfile                         # Production Nginx container manifest
├── nginx.conf                         # Reverse proxy & static caching configuration
├── package.json                       # Dependencies & build scripts
├── tsconfig.json                      # TypeScript compiler configuration
└── vite.config.ts                     # Vite build & development proxy setup
```

### 3.3 Main Entrypoints & Tab Routing System
1. **Root Mounting (`main.tsx`)**:
   Initializes the React 18 Concurrent Root via `ReactDOM.createRoot` and mounts `App.tsx` wrapped inside `AuthProvider`:
   ```tsx
   ReactDOM.createRoot(document.getElementById('root')!).render(
     <React.StrictMode>
       <AuthProvider>
         <App />
       </AuthProvider>
     </React.StrictMode>
   );
   ```
2. **Session Gatekeeper & View Switching (`App.tsx`)**:
   Unlike heavyweight client-side routers (e.g. `react-router-dom`) which increase bundle overhead and routing complexity in retail desktop POS environments, SUVARNA ERP uses an efficient, high-speed active-tab state switcher:
   - Evaluates `useAuth()` loading state: displays a stylized gold loading spinner while session validation occurs against `/api/v1/auth/me`.
   - If unauthenticated, displays `LoginForm`.
   - Once authenticated, renders `Layout` hosting the active tab view:
     - `'billing'` $\rightarrow$ `BillingView` (default counter screen)
     - `'dashboard'` $\rightarrow$ `DashboardView`
     - `'inventory'` $\rightarrow$ `InventoryView`
     - `'customers'` $\rightarrow$ `CustomersView`
     - `'returns'` $\rightarrow$ `ReturnsView`
     - `'categories'` $\rightarrow$ `CategoriesView`
     - `'settings'` $\rightarrow$ `SettingsView`
   - Manages a shared `ratesRefreshKey` incremented whenever metal rates are saved in settings, triggering instantaneous re-fetching in the header ticker.

### 3.4 State Management & Context Architecture
- **Global Authentication Context (`AuthContext.tsx`)**:
  - Exposes `user` (`UserDto | null`), `loading` (boolean), `login(credentials)`, and `logout()`.
  - Automatically invokes `/api/v1/auth/me` on initial mount to restore sessions from HTTP-Only cookies.
- **Local Component State Optimization**:
  - Leverages standard React hooks (`useState`, `useEffect`, `useMemo`, `useRef`).
  - Heavy multi-item calculations (such as real-time item subtotal, making charges, 3% GST, old gold deduction, and net monetary payable) are evaluated synchronously on state updates using pure mathematical utility functions, avoiding external state manager overhead.

### 3.5 API Communication Layer (`api.ts`)
All network interactions are centralized through a single pre-configured Axios instance:
```typescript
import axios from 'axios';

export const api = axios.create({
  baseURL: '/',
  withCredentials: true, // Guarantees HTTP-Only session cookies are transmitted
  headers: {
    'Content-Type': 'application/json',
  },
});
```
- In development, `vite.config.ts` proxies `/api` requests to `http://localhost:3000`.
- In production, Nginx reverse-proxies `/api/` traffic directly to the backend container.

### 3.6 UI/UX Design System & Styling Approach
- **Theme Palette**: Deep Dark Slate Navy background (`bg-slate-950`, `bg-slate-900`) paired with Gold/Amber primary accents (`amber-500`, `amber-400`, `amber-600`) reflecting the luxury jewellery domain.
- **Card-Based Visual Hierarchy**: Slate panels with fine borders (`border-slate-800`), rounded corners (`rounded-xl`), and subtle drop shadows.
- **Status Badging**: Consistent color coding across the entire application:
  - Active / Paid / In Stock / Resolved: Emerald (`bg-emerald-500/10 text-emerald-400 border-emerald-500/20`)
  - Warning / Lapsed / Damaged / Credit: Amber (`bg-amber-500/10 text-amber-400 border-amber-500/20`)
  - Invalid / Void / Cancelled / Scrap: Rose (`bg-rose-500/10 text-rose-400 border-rose-500/20`)
  - Informational / System: Cyan / Blue (`bg-cyan-500/10 text-cyan-400 border-cyan-500/20`)

### 3.7 Dual Layout Invoice Printing Architecture
SUVARNA ERP incorporates a specialized print engine within `BillingView.tsx` supporting two completely distinct hardware print targets via CSS print isolation (`index.css`):
1. **A4 Statutory Tax Invoice**:
   - Layout: Full-width page with store GSTIN, state code, PAN, customer details, bank IFSC, itemized table with HSN 7113, weight breakup, making charges, 3% GST split (1.5% CGST + 1.5% SGST), old gold trade-in particulars, currency in Indian words, and customer signature line.
2. **80mm POS Thermal Receipt Slip**:
   - Layout: Fixed 72mm-80mm width with compact typography, dashed separator rules, concise line items, total payable, and payment method details.
3. **Print CSS Isolation (`@media print`)**:
   - Hides navigation bars, buttons, tickers, and modal backdrops (`display: none !important`).
   - Forces pure white background with pitch-black text for sharp thermal and laser printouts.

### 3.8 Indian Numbering System Currency Converter (`numberToWords.ts`)
Converts numeric currency values into formal Indian words conforming to statutory tax standards:
- Correctly parses Indian numerical denominations: **Crores** ($10^7$), **Lakhs** ($10^5$), **Thousands** ($10^3$), **Hundreds** ($10^2$), Rupees, and Paise.
- Example: `₹1,45,250.50` $\rightarrow$ *"One Lakh Forty Five Thousand Two Hundred Fifty Rupees and Fifty Paise Only"*.

---

# SECTION 4: Complete Backend Architecture

### 4.1 Backend Technology Stack
The backend is built with **NestJS 10.3.8**, an enterprise progressive Node.js framework designed for scalable, testable, and loosely coupled modular applications.

| Component | Technology | Version | Purpose |
|---|---|---|---|
| **Runtime** | Node.js (Alpine) | `20.12.x LTS` | High-performance asynchronous JavaScript engine |
| **Framework** | NestJS | `10.3.8` | Modular inversion-of-control (IoC) backend framework |
| **Language** | TypeScript | `5.4.5` | Type-safe backend engineering |
| **Database ORM** | Prisma Client | `5.14.0` | Type-safe SQL query generation and migration management |
| **Password Hashing**| bcryptjs | `2.4.3` | Cryptographic password hashing (10 salt rounds) |
| **Session Security**| Node.js `crypto` | Native | HMAC-SHA-256 tokens and constant-time verification |
| **Validation** | Zod | `3.23.8` | Schema parsing and request body sanitization |
| **Cookie Parser** | cookie-parser | `1.4.6` | HTTP-Only cookie parsing middleware |

### 4.2 Backend Directory Structure
```text
apps/backend/
├── prisma/
│   ├── migrations/               # 9 sequential PostgreSQL migrations
│   ├── schema.prisma             # Relational database schema (23 models)
│   └── seed.ts                   # Master database seeding script
├── src/
│   ├── common/
│   │   ├── decorators/           # Custom parameter decorators (@CurrentUser, @Roles)
│   │   ├── filters/              # Global exception filters (AllExceptionsFilter)
│   │   ├── guards/               # AuthGuard (session verification), RolesGuard (RBAC)
│   │   ├── security/             # Session cryptography (session.util.ts)
│   │   └── utils/                # CSV generation & sanitization (csv.util.ts)
│   ├── modules/
│   │   ├── analytics/            # BI metrics, sales registers, trend engines
│   │   ├── auth/                 # Login, session cookies, logout, /me
│   │   ├── billing/              # Invoice generation, GST math, version snapshots
│   │   ├── categories/           # Jewellery categories, default purities
│   │   ├── customers/            # Directory, balances, PAN/Aadhaar compliance
│   │   ├── expenses/             # Store operating overhead recording
│   │   ├── inventory/            # Tagged ornaments, barcodes, stock movements
│   │   ├── ledger/               # Double-entry customer statements & reconciliation
│   │   ├── profitability/        # Specific identification COGS & net margins
│   │   ├── refunds/              # Cash/UPI refunds & store credit settlements
│   │   ├── retention/            # Lapsed customer CRM & follow-up logging
│   │   ├── returns/              # Return memos, physical condition grading
│   │   ├── settings/             # Store branding, daily gold/silver rates
│   │   └── users/                # Staff user accounts & role management
│   ├── app.module.ts             # Root module wiring all 14 feature modules
│   ├── main.ts                   # Server bootstrap, CORS, cookie parser, port
│   └── prisma.service.ts         # Prisma database lifecycle provider
├── Dockerfile                     # Multi-stage production container manifest
├── package.json                   # Dependencies & test scripts
└── tsconfig.json                  # Backend TypeScript compiler configuration
```

### 4.3 Complete HTTP Request Lifecycle
Every HTTP request follows a deterministic 10-stage lifecycle through the architecture:

```mermaid
sequenceDiagram
    autonumber
    actor Client as React Client (Browser)
    participant Nginx as Nginx Reverse Proxy (:80)
    participant Nest as NestJS Server (:3000)
    participant Filter as AllExceptionsFilter
    participant Guard as AuthGuard & RolesGuard
    participant Ctrl as Controller
    participant Zod as Zod Validation Schema
    participant Svc as Service Layer
    participant Prisma as Prisma ORM Client
    participant DB as PostgreSQL 16 Database

    Client->>Nginx: HTTP Request (with session_id Cookie)
    Nginx->>Nest: Proxy Pass to http://backend:3000
    Nest->>Filter: Enters Global Exception Boundary
    Nest->>Guard: Execute AuthGuard (Validate HMAC Signature)
    Guard->>Prisma: Fetch User by Session userId
    Prisma->>DB: SELECT * FROM "User" WHERE id = ?
    DB-->>Prisma: User Record
    Prisma-->>Guard: Active User Context
    Guard->>Guard: Execute RolesGuard (Verify @Roles decorator)
    Guard-->>Nest: Grant Access & Attach req.user
    Nest->>Ctrl: Route to Handler Method
    Ctrl->>Zod: Parse Request Body (DTO Schema)
    Zod-->>Ctrl: Validated Strong-Typed Payload
    Ctrl->>Svc: Invoke Service Method
    Svc->>Prisma: Execute prisma.$transaction([...])
    Prisma->>DB: Atomic SQL Transactions (BEGIN ... COMMIT)
    DB-->>Prisma: Persisted Records
    Prisma-->>Svc: Domain Entities
    Svc-->>Ctrl: DTO Result
    Ctrl-->>Nest: Serialized Response { success: true, data }
    Nest-->>Nginx: HTTP 200/201 JSON
    Nginx-->>Client: Final HTTP Response
```

### 4.4 Exception Handling & Logging Architecture
- **Global Exception Filter (`AllExceptionsFilter.ts`)**:
  Catches all unhandled exceptions and standardizes the error response shape:
  ```json
  {
    "success": false,
    "message": "Specific error explanation or validation failure",
    "timestamp": "2026-11-20T17:38:57.123Z"
  }
  ```
  Distinguishes between standard `HttpException` (e.g. `BadRequestException`, `UnauthorizedException`, `ForbiddenException`) and unexpected runtime `Error` instances, preventing internal server stack traces from leaking to client browsers.

### 4.5 Transaction Atomicity & Concurrency Guarantees
All critical financial operations are wrapped inside `prisma.$transaction(async (tx) => { ... })` blocks:
- **Sales Creation**: Creates `SalesInvoice`, creates `SalesInvoiceItem` records, creates `OldGoldExchangeItem` records, updates `InventoryItem` status to `SOLD`, posts `SALE` debit to `CustomerLedgerEntry`, posts `PAYMENT` credit to `CustomerLedgerEntry`, and updates customer `currentBalance` atomically.
- **Returns & Refunds**: Re-grades stock condition, generates return records, creates balancing ledger entries, and sets settlement statuses atomically. If any sub-operation fails, the entire transaction rolls back completely.

---

# SECTION 5: Complete Database Architecture

### 5.1 Database Technology & ORM
- **Database Engine**: PostgreSQL `16-alpine` (ACID compliant, relational, enterprise-grade).
- **ORM**: Prisma ORM `5.14.0`.
- **Database Connection String**: Configured via `DATABASE_URL` with connection pooling.

### 5.2 All 23 Relational Models & Schemas

Below is the exhaustive specification of all 23 models defined in `apps/backend/prisma/schema.prisma`:

#### 1. `User`
- **Purpose**: System operators, cashiers, and administrators.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `email`: `String` (Unique)
  - `passwordHash`: `String`
  - `name`: `String`
  - `role`: `String` (`"ADMIN"` or `"STAFF"`, default `"STAFF"`)
  - `isActive`: `Boolean` (Default `true`)
  - `createdAt`: `DateTime` (Default `now()`)
  - `updatedAt`: `DateTime` (Updated at)
- **Relationships**: One-to-Many with `SalesInvoice`, `Return`, `Refund`, `AuditLog`, `StockMovement`, `Expense`, `CustomerFollowUp`.

#### 2. `BusinessSettings`
- **Purpose**: Single-row configuration master for store branding, tax identifiers, and daily precious metal rates.
- **Fields**:
  - `id`: `String` (Primary Key, default `"default"`)
  - `shopName`: `String` (Default `"SUVARNA Jewellery"`)
  - `tagline`, `address`, `city`, `state`, `stateCode`, `phone`, `email`, `gstin`, `pan`, `bankName`, `bankAccountNo`, `bankIfsc`, `termsConditions`: `String?`
  - `invoicePrefix`: `String` (Default `"INV"`)
  - `defaultGstRate`: `Decimal(5, 2)` (Default `3.00`)
  - `todayGold22kRate`, `todayGold24kRate`, `todayGold18kRate`, `todayGold20kRate`, `todayGold14kRate`, `todaySilverRate`: `Decimal(10, 2)`
  - `updatedAt`: `DateTime`

#### 3. `Category`
- **Purpose**: Jewellery product classification master.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `name`: `String` (Unique)
  - `metalType`: `String` (`"GOLD"`, `"SILVER"`, `"PLATINUM"`, `"DIAMOND"`)
  - `defaultPurity`: `String?` (`"22K"`, `"24K"`, `"18K"`, `"925"`)
  - `defaultHsnCode`: `String` (Default `"7113"`)
  - `gstRate`: `Decimal(5, 2)` (Default `3.00`)
  - `discountRate`: `Decimal(5, 2)` (Default `0.00`)
  - `isActive`: `Boolean` (Default `true`)
  - `createdAt`: `DateTime`

#### 4. `Customer`
- **Purpose**: Client profile, tax identifiers, and running account balances.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `name`: `String`
  - `phone`, `email`, `address`, `city`, `state`, `pan`, `gstin`: `String?`
  - `openingBalance`: `Decimal(12, 2)` (Default `0.00`)
  - `openingBalanceType`: `String` (`"DEBIT"` or `"CREDIT"`)
  - `currentBalance`: `Decimal(12, 2)` (Default `0.00`)
  - `isActive`: `Boolean` (Default `true`)
  - `createdAt`: `DateTime`
- **Indexes**: `@@index([phone])`.

#### 5. `DailyMetalRate`
- **Purpose**: Immutable chronological archive of precious metal market rates.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `rateDate`: `DateTime` (`@db.Date`, Unique)
  - `gold22kRate`, `gold24kRate`, `silverRate`: `Decimal(10, 2)`
  - `gold18kRate`, `gold20kRate`, `gold14kRate`: `Decimal(10, 2)?`
  - `createdById`: `String?`
  - `createdAt`, `updatedAt`: `DateTime`
- **Indexes**: `@@unique([rateDate])`, `@@index([rateDate])`.

#### 6. `SalesInvoice`
- **Purpose**: Core commercial sales document recording customer billing.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `invoiceNumber`: `String` (Unique, e.g. `INV-2026-0001`)
  - `invoiceDate`: `DateTime` (Default `now()`)
  - `customerId`: `String?` (Foreign Key $\rightarrow$ `Customer.id`)
  - `customerName`: `String`
  - `customerPhone`: `String?`
  - `goldRate22k`, `goldRate24k`, `silverRate`: `Decimal(10, 2)`
  - `grossItemsAmount`, `taxableAmount`, `totalTaxAmount`, `netAmount`, `paidAmount`, `balanceAmount`: `Decimal(12, 2)`
  - `oldGoldDeduction`, `totalDiscount`, `cgstAmount`, `sgstAmount`, `igstAmount`: `Decimal(12, 2)`
  - `roundOff`: `Decimal(5, 2)` (Default `0.00`)
  - `gstRate`: `Decimal(5, 2)` (Default `3.00`)
  - `status`: `String` (`"ACTIVE"`, `"INVALID"`, `"SUPERSEDED"`)
  - `version`: `Int` (Default `1`)
  - `isCurrent`: `Boolean` (Default `true`)
  - `parentInvoiceId`: `String?` (Self-referential relation for version history)
  - `createdById`: `String` (Foreign Key $\rightarrow$ `User.id`)
  - `editCount`: `Int` (Default `0`)
  - `invalidatedAt`, `invalidatedById`, `invalidationReason`: Audit fields

#### 7. `SalesInvoiceItem`
- **Purpose**: Line items representing specific jewellery ornaments on an invoice.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `invoiceId`: `String` (Foreign Key $\rightarrow$ `SalesInvoice.id`, Cascade Delete)
  - `inventoryItemId`: `String?` (Foreign Key $\rightarrow$ `InventoryItem.id`)
  - `categoryId`: `String?` (Foreign Key $\rightarrow$ `Category.id`)
  - `categoryName`, `description`, `designStyle`, `metalType`, `purity`, `hsnCode`: `String`
  - `grossWeight`, `stoneWeight`, `netWeight`: `Decimal(12, 3)` (Gram weight precision)
  - `stoneCarat`: `Decimal(8, 2)?`
  - `metalRatePerGram`: `Decimal(10, 2)`
  - `metalValue`, `stoneCharges`, `makingCharges`, `discountAmount`, `taxableAmount`, `gstAmount`, `totalItemAmount`: `Decimal(12, 2)`
  - `costOfGoodsSold`: `Decimal(12, 2)?` (For specific identification margin tracking)

#### 8. `SalesInvoiceHistory`
- **Purpose**: Immutable change-audit snapshot preserving superseded invoice revisions.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `invoiceId`: `String` (Foreign Key $\rightarrow$ `SalesInvoice.id`)
  - `version`: `Int`
  - `snapshot`: `String` (`@db.Text`, Complete JSON dump of the invoice state)
  - `changeReason`: `String`
  - `changedById`, `changedByName`, `changedByRole`, `changedFields`: Audit metadata
  - `createdAt`: `DateTime`

#### 9. `BillCorrectionRequest`
- **Purpose**: Formal staff-to-admin request workflow for modifying finalized bills.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `invoiceId`: `String` (Foreign Key $\rightarrow$ `SalesInvoice.id`)
  - `requestedById`, `requestedByName`, `requestedByRole`, `reason`: `String`
  - `status`: `String` (`"PENDING"`, `"RESOLVED"`, `"REJECTED"`)
  - `resolvedById`, `resolvedByName`, `resolutionNotes`: `String?`

#### 10. `OldGoldExchangeItem`
- **Purpose**: Old gold trade-in line items associated with a sales invoice.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `invoiceId`: `String` (Foreign Key $\rightarrow$ `SalesInvoice.id`, Cascade Delete)
  - `description`: `String`
  - `grossWeight`, `dustMeltingDeduction`, `netFineWeight`: `Decimal(12, 3)`
  - `purityPercentage`: `Decimal(5, 2)`
  - `ratePerGram`: `Decimal(10, 2)`
  - `totalExchangeValue`: `Decimal(12, 2)`

#### 11. `PaymentReceipt`
- **Purpose**: Monetary payment records collected against sales or credit accounts.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `receiptNumber`: `String` (Unique)
  - `date`: `DateTime`
  - `invoiceId`: `String?`, `customerId`: `String?`
  - `paymentMode`: `String` (`"CASH"`, `"CARD"`, `"UPI"`, `"BANK_TRANSFER"`, `"CHEQUE"`)
  - `amount`: `Decimal(12, 2)`
  - `referenceNumber`, `notes`: `String?`

#### 12. `CustomerLedgerEntry`
- **Purpose**: Authoritative double-entry running ledger transactions.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `customerId`: `String` (Foreign Key $\rightarrow$ `Customer.id`)
  - `date`: `DateTime`
  - `entryType`: `String` (`"OPENING_BALANCE"`, `"SALE"`, `"PAYMENT"`, `"RETURN"`, `"REFUND"`, `"CUSTOMER_CREDIT"`, `"ADJUSTMENT"`)
  - `debitAmount`, `creditAmount`, `runningBalance`: `Decimal(12, 2)`
  - `status`: `String` (`"ACTIVE"`, `"SUPERSEDED"`, `"INVALIDATED"`)
  - `referenceInvoiceId`, `referencePaymentId`, `referenceReturnId`, `referenceRefundId`: `String?`
  - `remarks`: `String?`, `metadata`: `String?` (`@db.Text`)
- **Indexes**: `@@index([customerId, date])`, `@@index([customerId, status])`.

#### 13. `Return`
- **Purpose**: Customer return memos.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `returnNumber`: `String` (Unique, e.g. `RET-2026-0001`)
  - `returnDate`: `DateTime`
  - `invoiceId`: `String` (Foreign Key $\rightarrow$ `SalesInvoice.id`)
  - `customerId`: `String` (Foreign Key $\rightarrow$ `Customer.id`)
  - `returnAmount`: `Decimal(12, 2)`
  - `reason`: `String` (`"DEFECTIVE"`, `"SIZE_EXCHANGE"`, `"BUYBACK"`, etc.)
  - `status`: `String` (Default `"ACTIVE"`)
  - `settlementStatus`: `String` (`"UNSETTLED"`, `"SETTLED"`)
  - `settledAt`: `DateTime?`, `settledById`: `String?`
  - `createdById`: `String` (Foreign Key $\rightarrow$ `User.id`)

#### 14. `ReturnItem`
- **Purpose**: Specific items received back in a return memo.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `returnId`: `String` (Foreign Key $\rightarrow$ `Return.id`, Cascade Delete)
  - `invoiceItemId`: `String` (Foreign Key $\rightarrow$ `SalesInvoiceItem.id`)
  - `description`: `String`
  - `returnWeight`: `Decimal(12, 3)?` (Actual received physical weight)
  - `returnAmount`: `Decimal(12, 2)`
  - `condition`: `String?` (`"INTACT"`, `"DAMAGED"`, `"ALTERED"`, `"SCRAP"`)

#### 15. `ReturnSequence`
- **Purpose**: Thread-safe monotonic sequence generator for return memo numbering.
- **Fields**: `year`: `Int` (Primary Key), `lastNumber`: `Int`.

#### 16. `Refund`
- **Purpose**: Monetary payout vouchers issued for settled returns.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `refundNumber`: `String` (Unique, e.g. `REF-2026-0001`)
  - `refundDate`: `DateTime`
  - `returnId`: `String` (Unique, 1-to-1 with `Return.id`)
  - `invoiceId`: `String`, `customerId`: `String`
  - `amount`: `Decimal(12, 2)`
  - `paymentMethod`: `String` (`"CASH"`, `"CARD"`, `"UPI"`)
  - `referenceNo`, `remarks`: `String?`
  - `createdById`: `String` (Foreign Key $\rightarrow$ `User.id`)

#### 17. `RefundSequence`
- **Purpose**: Monotonic sequence generator for refund vouchers.
- **Fields**: `year`: `Int` (Primary Key), `lastNumber`: `Int`.

#### 18. `AuditLog`
- **Purpose**: System security and governance audit trail.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `entityName`: `String`, `entityId`: `String`
  - `action`: `String` (`"CREATE"`, `"UPDATE"`, `"DELETE"`, `"LOGIN"`, `"SETTINGS_UPDATE"`)
  - `changes`: `String?` (JSON diff)
  - `performedById`: `String` (Foreign Key $\rightarrow$ `User.id`)
  - `performedAt`: `DateTime`
  - `ipAddress`, `userAgent`: `String?`

#### 19. `Supplier`
- **Purpose**: Bullion dealers, manufacturers, and karigars supplying jewellery.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `supplierCode`: `String` (Unique, e.g. `SUP-001`)
  - `name`: `String`, `contactPerson`, `phone`, `email`, `address`, `city`, `state`, `gstin`, `pan`: `String?`
  - `openingBalance`, `currentBalance`: `Decimal(12, 2)`
  - `isActive`: `Boolean`

#### 20. `InventoryItem`
- **Purpose**: Tagged jewellery ornaments tracked via Specific Identification Costing.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `itemCode`: `String` (Unique, e.g. `TAG-2026-0001`)
  - `trackingType`: `String` (Default `"TAGGED"`)
  - `categoryId`: `String?` (Foreign Key $\rightarrow$ `Category.id`)
  - `categoryName`, `metalType`, `purity`, `hsnCode`, `description`, `designStyle`: `String`
  - `grossWeight`, `stoneWeight`, `netWeight`: `Decimal(12, 3)`
  - `stoneCarat`: `Decimal(8, 2)?`, `quantity`: `Int` (Default `1`)
  - `status`: `String` (`"IN_STOCK"`, `"RESERVED"`, `"SOLD"`, `"RETURNED"`, `"DAMAGED"`, `"MELTED"`)
  - `metalCostPerGram`: `Decimal(10, 2)`
  - `makingChargeCost`, `stoneCost`, `totalPurchaseCost`: `Decimal(12, 2)`
  - `supplierId`: `String?` (Foreign Key $\rightarrow$ `Supplier.id`)
  - `purchaseDate`: `DateTime`
  - `soldAt`: `DateTime?`, `soldInvoiceId`: `String?`, `soldInvoiceItemId`: `String?`
- **Indexes**: `@@index([itemCode])`, `@@index([status])`, `@@index([metalType, purity])`.

#### 21. `StockMovement`
- **Purpose**: Complete physical audit log of all inventory inward, outward, and adjustment movements.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `movementNumber`: `String` (Unique, e.g. `STK-2026-0001`)
  - `movementDate`: `DateTime`
  - `movementType`: `String` (`"PURCHASE_INWARD"`, `"SALE_OUTWARD"`, `"CUSTOMER_RETURN_INWARD"`, `"ADJUSTMENT_ADD"`, `"ADJUSTMENT_REDUCE"`, `"DAMAGED"`, `"SCRAP_MELT"`)
  - `inventoryItemId`: `String` (Foreign Key $\rightarrow$ `InventoryItem.id`, Cascade Delete)
  - `quantityChange`: `Int`, `grossWeightChange`, `netWeightChange`: `Decimal(12, 3)`
  - `unitCost`, `totalCost`: `Decimal(12, 2)`
  - `referenceType`, `referenceId`: `String?`
  - `performedById`: `String?` (Foreign Key $\rightarrow$ `User.id`)
  - `remarks`: `String?`

#### 22. `Expense`
- **Purpose**: Store operating overheads.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `expenseNumber`: `String` (Unique, e.g. `EXP-2026-0001`)
  - `expenseDate`: `DateTime`
  - `category`: `String` (`"RENT"`, `"SALARIES"`, `"ELECTRICITY"`, `"MAINTENANCE"`, `"MARKETING"`, `"SECURITY"`, `"PACKAGING"`, `"MISC"`)
  - `amount`: `Decimal(12, 2)`
  - `paymentMode`: `String` (`"CASH"`, `"UPI"`, `"CARD"`, `"BANK_TRANSFER"`)
  - `referenceNumber`, `payeeName`, `description`: `String`
  - `createdById`: `String` (Foreign Key $\rightarrow$ `User.id`)

#### 23. `CustomerFollowUp`
- **Purpose**: Customer retention CRM logs and re-engagement campaign attribution.
- **Fields**:
  - `id`: `String` (UUID, Primary Key)
  - `customerId`: `String` (Foreign Key $\rightarrow$ `Customer.id`, Cascade Delete)
  - `contactDate`: `DateTime`
  - `channel`: `String` (`"PHONE_CALL"`, `"IN_STORE_VISIT"`, `"DIRECT_MESSAGE"`, `"OTHER"`)
  - `followUpType`: `String` (`"LAPSED_REACTIVATION"`, `"ANNIVERSARY_GREETING"`, `"NEW_COLLECTION"`)
  - `status`: `String` (`"CONTACTED"`, `"SCHEDULED"`, `"INTERESTED"`, `"NOT_INTERESTED"`, `"PURCHASED"`)
  - `remarks`: `String?`
  - `recordedById`: `String` (Foreign Key $\rightarrow$ `User.id`)
  - `resultingInvoiceId`: `String?` (Foreign Key $\rightarrow$ `SalesInvoice.id`)

### 5.3 Database Migration History
All schema evolutions are preserved in sequential, idempotent SQL migrations under `apps/backend/prisma/migrations/`:
1. `20260916154225_init_postgresql`: Core User, Customer, and Category entities.
2. `20260916160217_phase2_schema`: Daily metal rates and business settings profile.
3. `20260918171500_phase3_sales_invoice_engine`: Sales invoices, line items, versioning, and history.
4. `20260918174500_phase3_missing_models`: Invoice audit logs and correction request workflows.
5. `20260919103600_phase3_1_shop_rates_audit`: Extended metal rates history table and indexes.
6. `20260925120000_phase4_1_ledger_schema`: Double-entry customer running ledgers.
7. `20260925140000_phase4_3_returns_schema`: Return memos and physical item condition tracking.
8. `20260925150000_phase4_4_refunds_schema`: Monetary refund records and settlement constraints.
9. `20261022170000_phase6_inventory_profitability_retention`: Inventory items, suppliers, stock movements, expenses, customer follow-ups, and old gold exchange items.
"""
