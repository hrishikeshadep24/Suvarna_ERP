# SUVARNA ERP — Comprehensive Technical Case Study & System Architecture Documentation

**Document Title**: Technical Case Study & Engineering Architecture Analysis of SUVARNA ERP  
**Academic Assignment**: Technical Case Study of a Real-Life Web Application  
**Target Domain**: Retail Enterprise Resource Planning (ERP), Jewellery FinTech & Inventory Management  
**Project Lead & Lead Engineer**: Hrishikesh Adep  
**Official Repository**: [hrishikeshadep24/Suvarna_ERP](https://github.com/hrishikeshadep24/Suvarna_ERP)  
**System Classification**: Full-Stack TypeScript Modular Monolith (NestJS + React + PostgreSQL + Prisma)  
**Verification Audit Date**: November 2026  
**Document Purpose**: Single Source of Truth for Technical Audit, Viva Voce Defense, and 15–20 Slide Presentation Preparation  

---

## 📑 Comprehensive Table of Contents

- [Executive Summary](#executive-summary)
- [SECTION 1: Project Introduction and Overview](#section-1-project-introduction-and-overview)
  - [1.1 Project Identification & Nomenclature](#11-project-identification--nomenclature)
  - [1.2 Domain Classification & Commercial Axioms](#12-domain-classification--commercial-axioms)
  - [1.3 The Core Problem Statement: Why Generic ERPs Fail in Jewellery Retail](#13-the-core-problem-statement-why-generic-erps-fail-in-jewellery-retail)
  - [1.4 Target Audience & User Personas](#14-target-audience--user-personas)
  - [1.5 Primary Business Use Cases](#15-primary-business-use-cases)
  - [1.6 Strategic Objectives & Technical Scope](#16-strategic-objectives--technical-scope)
  - [1.7 Deployment & Verification Status](#17-deployment--verification-status)
- [SECTION 2: Complete Functionalities and Modules](#section-2-complete-functionalities-and-modules)
  - [2.1 Module 1: Authentication & Session Security Module](#21-module-1-authentication--session-security-module)
  - [2.2 Module 2: User & Staff Administration Module](#22-module-2-user--staff-administration-module)
  - [2.3 Module 3: Business Profile & Metal Rate Management Module](#23-module-3-business-profile--metal-rate-management-module)
  - [2.4 Module 4: Jewellery Category Master Module](#24-module-4-jewellery-category-master-module)
  - [2.5 Module 5: Customer Directory & KYC Module](#25-module-5-customer-directory--kyc-module)
  - [2.6 Module 6: Counter Sales Billing & GST Pricing Engine](#26-module-6-counter-sales-billing--gst-pricing-engine)
  - [2.7 Module 7: Customer Ledger (Khata) & Statement Module](#27-module-7-customer-ledger-khata--statement-module)
  - [2.8 Module 8: Jewellery Returns & Exchanges Module](#28-module-8-jewellery-returns--exchanges-module)
  - [2.9 Module 9: Monetary Refunds & Store Credit Settlement Module](#29-module-9-monetary-refunds--store-credit-settlement-module)
  - [2.10 Module 10: Inventory & Specific Identification Tagging Module](#210-module-10-inventory--specific-identification-tagging-module)
  - [2.11 Module 11: Operating Expenses & Overhead Tracking Module](#211-module-11-operating-expenses--overhead-tracking-module)
  - [2.12 Module 12: Specific Identification Profitability Module](#212-module-12-specific-identification-profitability-module)
  - [2.13 Module 13: Customer Retention & CRM Engagement Module](#213-module-13-customer-retention--crm-engagement-module)
  - [2.14 Module 14: Business Intelligence & Analytics Module](#214-module-14-business-intelligence--analytics-module)
- [SECTION 3: Complete Frontend Architecture](#section-3-complete-frontend-architecture)
- [SECTION 4: Complete Backend Architecture](#section-4-complete-backend-architecture)
- [SECTION 5: Complete Database Architecture](#section-5-complete-database-architecture)
- [SECTION 6: API Documentation](#section-6-api-documentation)
- [SECTION 7: Complete Technology Stack](#section-7-complete-technology-stack)
- [SECTION 8: Third-Party Services and API Integrations](#section-8-third-party-services-and-api-integrations)
- [SECTION 9: Authentication, Authorization and Security](#section-9-authentication-authorization-and-security)
- [SECTION 10: Payment and Transaction Processing](#section-10-payment-and-transaction-processing)
- [SECTION 11: System Architecture & Workflow Diagrams](#section-11-system-architecture--workflow-diagrams)
- [SECTION 12: Hosting, Cloud Computing and DevOps](#section-12-hosting-cloud-computing-and-devops)
- [SECTION 13: AI Integration](#section-13-ai-integration)
- [SECTION 14: Testing, Debugging and Maintenance](#section-14-testing-debugging-and-maintenance)
- [SECTION 15: Performance and Scalability](#section-15-performance-and-scalability)
- [SECTION 16: Business Model & Monetization Strategy](#section-16-business-model--monetization-strategy)
- [SECTION 17: In-Depth Competitor Analysis](#section-17-in-depth-competitor-analysis)
- [SECTION 18: Advantages, Limitations and Technical Challenges](#section-18-advantages-limitations-and-technical-challenges)
- [SECTION 19: Future Strategic Enhancements](#section-19-future-strategic-enhancements)
- [SECTION 20: Project UI Screens & Visual Evidence Catalog](#section-20-project-ui-screens--visual-evidence-catalog)
- [SECTION 21: Project Development History & Architectural Decisions](#section-21-project-development-history--architectural-decisions)
- [SECTION 22: Final Assignment Requirement Mapping](#section-22-final-assignment-requirement-mapping)
- [SECTION 23: Complete References, Official Documentation & Source URLs](#section-23-complete-references-official-documentation--source-urls)

---

## 🔍 Mandatory Accuracy and Verification Legends

In accordance with strict technical audit guidelines, all architectural components, models, endpoints, and behaviors within this document are classified under one of the following authoritative verifications:

- **[IMPLEMENTED AND VERIFIED]**: Extracted directly from production source code, unit/integration test suites, and running container builds.
- **[CONFIGURED BUT UNVERIFIED]**: Present in configuration or deployment files, but runtime environment validation is pending.
- **[PARTIALLY IMPLEMENTED]**: Architectural foundations or database structures exist, but UI integration or operational workflows are incomplete.
- **[NOT IMPLEMENTED]**: Absent from the codebase; explicitly noted to prevent false technical claims.
- **[PROPOSED ENHANCEMENT]**: Architectural recommendation designed for future engineering iterations.
- **[EXTERNAL RESEARCH REQUIRED]**: Verified against external commercial, regulatory, or academic sources.

---

## 📌 Executive Summary

**SUVARNA ERP** is an enterprise-grade retail enterprise resource planning system designed and implemented to solve the specific commercial, operational, statutory, and accounting challenges faced by independent and small-to-medium retail jewellers across India. 

Unlike conventional fast-moving consumer goods (FMCG) or apparel retail—where items possess static prices, standard stock-keeping units (SKUs), and simple cost-of-goods-sold (COGS)—jewellery retail operates on dynamic market-driven fundamentals. These include intraday precious metal price volatility (Gold 24K, 22K, 18K, 14K, and Silver per gram), purity karats, complex making charges (both fixed and per-gram), gemstone valuations, old gold trade-in economics (dual settlement tender), and stringent Indian Goods and Services Tax (GST) compliance under HSN Code 7113.

The system is constructed as a **Type-Safe Full-Stack TypeScript Modular Monolith** within an npm monorepo (`apps/backend`, `apps/frontend`, `packages/shared`). It couples an intuitive, single-screen React 18 counter billing interface with an enterprise NestJS backend and an ACID-compliant PostgreSQL 16 database accessed via Prisma ORM. 

Key milestones verified in the repository include:
1. **Zero-Error Frontend Compilation**: Transforms 1,586 modules into an optimized SPA bundle (`dist/index.html` 0.54 kB, `index.css` 40.38 kB, `index.js` 633.12 kB).
2. **100% Backend Test Pass Rate**: 32 test suites comprising 301 automated unit, integration, and E2E tests verifying financial math, session cryptography, ledger balance invariants, and CWE-1236 CSV injection protection.
3. **Multi-Stage Production Deployment**: Ready for isolated container deployment using Docker Compose, non-root Node 20 runtime, and Nginx reverse proxying.

---

# SECTION 1: Project Introduction and Overview

### 1.1 Project Identification & Nomenclature
- **Full Project Name**: SUVARNA ERP — Jewellery Retail Enterprise Resource Planning System
- **Repository Identifier**: `hrishikeshadep24/Suvarna_ERP`
- **Etymology**: Derived from the Sanskrit word *Suvarna* (सुवर्ण), meaning "gold" or "of beautiful colour," representing purity, trust, and wealth in the Indian commercial subcontinent.
- **Version**: `1.0.0` (Production Release Candidate)

### 1.2 Domain Classification & Commercial Axioms
- **Primary Domain**: Retail Enterprise Resource Planning (ERP), Point of Sale (POS), and FinTech.
- **Sub-Domain**: Precious Metals, Gemstones, and Luxury Jewellery Retail Management.
- **Regulatory Framework**: Indian Goods and Services Tax (GST) Act, Bureau of Indian Standards (BIS) Hallmarking, Prevention of Money Laundering Act (PMLA) for high-value cash transactions (> ₹2,00,000 requiring PAN/Aadhaar recording).

### 1.3 The Core Problem Statement: Why Generic ERPs Fail in Jewellery Retail
Generic POS and ERP solutions (such as basic Shopify stores, WooCommerce, square POS, or standard Odoo retail modules) completely fail in Indian retail jewellery establishments due to six unyielding domain challenges:

1. **Dual Settlement Economics (The Old Gold Dilemma)**:
   In traditional jewellery retail, over 40% of sales transactions involve customers trading in old, unrefined, or broken gold ornaments to fund new purchases. Generic retail systems treat trade-ins as simple discounts. Under Indian GST law, this is legally non-compliant. The statutory 3% GST (1.5% CGST + 1.5% SGST) must be levied on the **Gross Supply Value** of the new ornament. The Old Gold allowance acts strictly as a **payment settlement tender** (analogous to partial cash). SUVARNA isolates the supply tax base from the trade-in tender credit.
2. **Intraday Volatile Metal Pricing**:
   Retail jewelers do not have fixed item prices. A gold necklace's price changes daily or even intraday based on Bullion exchange rates. The ERP must evaluate items based on `(Net Fine Weight × Today's Metal Rate)`.
3. **Complex Ornament Pricing Anatomy**:
   An ornament's retail price is composed of distinct variables:
   $$\text{Item Total} = \left[(\text{Gross Weight} - \text{Stone Weight}) \times \text{Rate/Gram}\right] + \text{Making Charges} + \text{Stone Charges} - \text{Discounts} + \text{3\% GST}$$
   Making charges can be configured either as a fixed rupee amount or per-gram of gross weight.
4. **Specific Identification Costing vs. FIFO/Weighted Average**:
   High-value jewellery pieces cannot be tracked via generic inventory assumptions (FIFO, LIFO, or Weighted Average). Every ring, chain, or bangle has an exact acquisition cost: the specific metal rate paid to the bullion dealer on the day of inwarding, the exact making charge paid to the *Karigar* (goldsmith), and the certified gemstone cost.
5. **Customer Running Ledgers (The Khata Culture)**:
   Indian jewellery stores operate on generational customer trust. Customers often pay a token deposit, take the jewellery for a family wedding, return old gold later, make UPI transfers across multiple installments, or maintain a running balance (*Khata*). The ERP must provide an unalterable double-entry customer ledger with running debit/credit parity.
6. **Regulatory Compliance (HSN 7113 & Dual Layout Printing)**:
   Jewellery invoices must feature HSN Code 7113, GSTIN, PAN, bank IFSC details, purity karats, stone carats, gross/net weights, and Indian Rupee amounts formatted in formal words (e.g., *One Lakh Forty-Five Thousand Rupees Only*).

### 1.4 Target Audience & User Personas
- **Persona 1: The Jewellery Store Owner / Managing Director (`ADMIN`)**
  - *Responsibilities*: Updates daily metal rates at 10:00 AM, reviews gross margins, configures GST parameters, monitors running credit balances, authorizes monetary refunds, reviews audit trails, and exports sales registers for GST returns (GSTR-1 and GSTR-3B).
- **Persona 2: Counter Cashier / Sales Staff (`STAFF`)**
  - *Responsibilities*: Fast single-screen counter billing, customer phone lookup, weighing scale inputs (gross and stone weights), old gold evaluation, payment collection across Cash/UPI/Card, and printing A4 tax invoices or 80mm thermal POS receipts.
- **Persona 3: Store Inventory & Stock Supervisor (`ADMIN` / `STAFF`)**
  - *Responsibilities*: Inwarding new tagged ornaments with unique barcodes (e.g. `TAG-2026-0001`), recording supplier invoices, physical stock audits, recording stock adjustments (damaged, scrap melt, physical recount), and monitoring aging inventory.
- **Persona 4: The Retail Consumer (End Customer)**
  - *Experience*: Receives professional, transparent tax invoices itemizing metal weight, purity, stone value, making charges, and trade-in receipts, with clear account balance statements.

### 1.5 Primary Business Use Cases
1. **Fast Counter Billing with Real-Time Rates**: Generating legally compliant GST invoices in under 60 seconds at peak festival hours.
2. **Old Gold Trade-In Valuation & Exchange**: Accurately calculating dust/melting deductions, fine weight, and purity percentages to provide trade-in credits without eroding the tax base.
3. **Customer Khata (Credit Ledger) Tracking**: Recording partial advance payments, post-dated cheques, bank transfers, and generating running customer statements.
4. **Jewellery Returns & Condition Audits**: Handling returns with condition grading (`INTACT`, `DAMAGED`, `ALTERED`, `SCRAP`) and strictly enforced settlement pathways (Monetary Refund vs. Store Credit).
5. **Specific Identification Costing & True Profitability**: Computing true Gross Margin and Net Operating Profit by deducting exact tagged acquisition costs and operating overheads (Rent, Salaries, Electricity) from net sales.
6. **Customer Retention CRM**: Tracking purchase intervals, flagging lapsed customers who haven't visited in 60+ days, and scheduling festive re-engagement campaigns.

### 1.6 Strategic Objectives & Technical Scope
- **Simplicity First**: Bill-centric base workflow that does not force complex inventory setups on small jewellers who prefer loose-item billing, while fully supporting piece-level barcode tracking when needed.
- **Absolute Financial Precision**: Use of PostgreSQL `DECIMAL(12, 2)` and `DECIMAL(12, 3)` to avoid floating-point rounding errors in weights (grams down to milligrams) and rupees.
- **Relational Integrity**: Complete audit logging, immutable ledger entries, and multi-version invoice revision tracking.
- **Zero Heavy Infrastructure Overhead**: Modular monolith design deployed via Docker Compose without the operational complexity of distributed microservices.

### 1.7 Deployment & Verification Status
- **Development Environment**: Verified running on local Node.js `v20.x`, Vite `5.2.11`, NestJS `10.3.8`, and containerized PostgreSQL 16 on port 5432.
- **Production Build**: Verified passing full workspace TypeScript compilation and multi-stage container packaging (`docker-compose.prod.yml`).
- **Test Automation Suite**: Verified 100% pass rate across 32 test suites and 301 automated Vitest tests.

---

# SECTION 2: Complete Functionalities and Modules

SUVARNA ERP implements 14 distinct, deeply integrated functional modules. Every module was discovered and verified directly from the project's source code files.

```mermaid
graph TD
    subgraph CoreSecurity ["Security & Governance"]
        M1["Module 1: Authentication & Session"]
        M2["Module 2: User & Staff Admin"]
        M3["Module 3: Settings & Metal Rates"]
        M4["Module 4: Category Master"]
    end

    subgraph CommerceEngine ["Counter Commerce & Accounting"]
        M5["Module 5: Customers & KYC"]
        M6["Module 6: Counter Billing & GST"]
        M7["Module 7: Customer Khata Ledger"]
        M8["Module 8: Returns & Exchanges"]
        M9["Module 9: Refunds & Settlements"]
    end

    subgraph OperationsBI ["Inventory & Business Intelligence"]
        M10["Module 10: Inventory & Tagging"]
        M11["Module 11: Operating Expenses"]
        M12["Module 12: Profitability & COGS"]
        M13["Module 13: Customer Retention CRM"]
        M14["Module 14: Analytics & Action Centre"]
    end

    M1 --> M2 & M3 & M5 & M6
    M3 --> M6
    M4 --> M6 & M10
    M5 --> M6 & M7 & M13
    M6 --> M7 & M8 & M10 & M12 & M14
    M8 --> M9 & M10 & M12
    M10 --> M12
    M11 --> M12
```

---

### 2.1 Module 1: Authentication & Session Security Module
- **Backend Location**: `apps/backend/src/modules/auth/`
- **Frontend Location**: `apps/frontend/src/components/LoginForm.tsx`, `apps/frontend/src/context/AuthContext.tsx`
- **Purpose**: Provides secure, cryptographic session management, identity verification, and role resolution for counter operators and store administrators.
- **Problems Solved**: Eliminates vulnerabilities associated with unencrypted local storage tokens and standard JWT expiration risks by utilizing server-side HTTP-Only cookies with HMAC-SHA-256 cryptographic signing.
- **Core Features**:
  - Secure credential validation against bcrypt-hashed passwords.
  - HMAC-SHA-256 signed session cookie issuance (`session_id`).
  - Session verification using `crypto.timingSafeEqual` to eliminate timing side-channel attacks.
  - Automatic session expiration enforcement (7-day maximum age).
  - Current user session inspection (`GET /api/v1/auth/me`).
  - Safe logout clearing HTTP-Only cookies with root path mapping.
- **User Interactions**: Store operators enter email and password at the login screen. Upon validation, the operator is authenticated and redirected to the main dashboard or billing counter.
- **Database Models**: `User` model.
- **API Endpoints**:
  - `POST /api/v1/auth/login`
  - `POST /api/v1/auth/logout`
  - `GET /api/v1/auth/me`
- **Validation & Business Rules**: Email must be valid; password must be at least 6 characters (`LoginSchema`). Production requires `SESSION_SECRET` $\ge 32$ characters. Inactive users are rejected immediately.
- **Implementation Status**: **[IMPLEMENTED AND VERIFIED]**

---

### 2.2 Module 2: User & Staff Administration Module
- **Backend Location**: `apps/backend/src/modules/users/`
- **Frontend Location**: Role guards embedded within `Layout.tsx`, `SettingsView.tsx`, and `BillingView.tsx`.
- **Purpose**: Manages store personnel accounts, enforces Role-Based Access Control (`ADMIN` vs `STAFF`), and tracks operator activities.
- **Problems Solved**: Prevents unauthorized staff from altering shop tax rates, daily metal prices, or performing sensitive financial adjustments.
- **Core Features**:
  - Staff user provisioning with automated password hashing (`bcryptjs` with 10 salt rounds).
  - Role assignment (`UserRole.ADMIN` or `UserRole.STAFF`).
  - Account deactivation toggle (`isActive` boolean) without destroying relational history.
  - Automatic injection of operator identifiers into invoices, returns, stock movements, and audit logs.
- **User Interactions**: Store owners view all staff accounts, create new cashier logins, and toggle active/inactive access.
- **Database Models**: `User`, `AuditLog`.
- **API Endpoints**:
  - `GET /api/v1/users` (Admin only)
  - `POST /api/v1/users` (Admin only)
  - `PATCH /api/v1/users/:id/toggle-active` (Admin only)
- **Validation & Business Rules**: Only users with the `ADMIN` role can access the endpoints. Duplicate emails are prohibited.
- **Implementation Status**: **[IMPLEMENTED AND VERIFIED]**

---

### 2.3 Module 3: Business Profile & Metal Rate Management Module
- **Backend Location**: `apps/backend/src/modules/settings/`
- **Frontend Location**: `apps/frontend/src/components/SettingsView.tsx`, `apps/frontend/src/components/MetalRateTicker.tsx`
- **Purpose**: Maintains the single source of truth for store branding, tax identifiers, bank details, and daily fluctuating market rates for precious metals.
- **Problems Solved**: Eliminates billing errors caused by outdated gold prices or incorrect GSTIN numbers.
- **Core Features**:
  - Store Profile configuration: Shop Name, Tagline, Address, City, State, State Code (`27` for Maharashtra), Phone, Email, GSTIN, PAN.
  - Bank Account & IFSC setup for invoice payment instructions.
  - Daily Metal Rates configuration: Gold 24K, 22K (916), 20K, 18K, 14K, and Silver rate per gram.
  - Live Precious Metal Ticker at the top of the counter interface with color-coded purity badges.
  - Rate History Tracking: Automatically archives daily rate snapshots into `DailyMetalRate` with date indexes (`rateDate`).
  - Invoice Prefix configuration (`INV-YYYY-`).
- **User Interactions**: Store owners access the Settings view every morning, input today's market rates, and click "Save Settings". The live ticker immediately broadcasts updated rates across all counter screens.
- **Database Models**: `BusinessSettings` (single-row master with ID `"default"`), `DailyMetalRate`.
- **API Endpoints**:
  - `GET /api/v1/settings`
  - `PUT /api/v1/settings` (Admin only)
  - `GET /api/v1/settings/rates`
  - `GET /api/v1/settings/rates-history`
- **Validation & Business Rules**: All metal rates must be non-negative decimals. GST rate must be between 0% and 100%. Staff users have read-only access.
- **Implementation Status**: **[IMPLEMENTED AND VERIFIED]**

---

### 2.4 Module 4: Jewellery Category Master Module
- **Backend Location**: `apps/backend/src/modules/categories/`
- **Frontend Location**: `apps/frontend/src/components/CategoriesView.tsx`
- **Purpose**: Organizes jewellery into standard trade categories with default purities, metal types, HSN codes, and category-level discount rules.
- **Problems Solved**: Accelerates counter billing by pre-populating standard HSN codes (7113/7114), metal types, and default purities when drafting bill items.
- **Core Features**:
  - Pre-seeded standard jewellery categories: Ring, Earrings, Necklace, Chain, Bangle, Bracelet, Pendant, Nose Pin, Silver Payal/Anklet, Silver Coin/Bar.
  - Metal Type classification: `GOLD`, `SILVER`, `PLATINUM`, `DIAMOND`, `OTHER`.
  - Default Purity Karat (`22K`, `24K`, `18K`, `925`, `999`).
  - Statutory HSN Code assignment (HSN 7113 for articles of jewellery; HSN 7114 for silversmith ware).
  - Configurable category GST override and promotional discount rates.
  - Soft-delete activation toggle (`isActive`) to preserve historical invoice integrity.
- **User Interactions**: Store managers can search, filter by metal, create custom categories (e.g. *Kundan Choker*), edit purities, or deactivate discontinued categories.
- **Database Models**: `Category`, `SalesInvoiceItem`, `InventoryItem`.
- **API Endpoints**:
  - `GET /api/v1/categories`
  - `GET /api/v1/categories/:id`
  - `POST /api/v1/categories` (Admin only)
  - `PUT /api/v1/categories/:id` (Admin only)
  - `PATCH /api/v1/categories/:id/toggle-status` (Admin only)
- **Validation & Business Rules**: Category names must be unique. Categories linked to existing sales invoices cannot be hard-deleted.
- **Implementation Status**: **[IMPLEMENTED AND VERIFIED]**

---

### 2.5 Module 5: Customer Directory & KYC Module
- **Backend Location**: `apps/backend/src/modules/customers/`
- **Frontend Location**: `apps/frontend/src/components/CustomersView.tsx`
- **Purpose**: Manages customer identities, compliance identifiers (PAN/Aadhaar/GSTIN), running account balances, and contact information.
- **Problems Solved**: Ensures compliance with Indian PMLA regulations requiring customer PAN for transactions exceeding ₹2,00,000, while maintaining customer trust via running khata accounts.
- **Core Features**:
  - Customer directory with real-time phone number and name searching.
  - Pagination and active/inactive status filtering.
  - Regulatory fields: PAN, Aadhaar, GSTIN, residential address, state code.
  - Opening balance configuration with explicit `DEBIT` (customer owes shop) vs. `CREDIT` (shop owes customer) semantics.
  - Authoritative running balance calculation (`currentBalance`).
  - Historical protection: Customers with transaction records are protected from hard deletion.
- **User Interactions**: Counter staff search for existing customers by typing 3 digits of a phone number or name; if not found, a quick-add modal allows customer registration in 15 seconds without leaving the billing screen.
- **Database Models**: `Customer`, `CustomerLedgerEntry`, `SalesInvoice`, `Return`, `Refund`, `CustomerFollowUp`.
- **API Endpoints**:
  - `GET /api/v1/customers`
  - `GET /api/v1/customers/:id`
  - `GET /api/v1/customers/:id/ledger`
  - `POST /api/v1/customers`
  - `PUT /api/v1/customers/:id`
  - `PATCH /api/v1/customers/:id/toggle-status`
  - `DELETE /api/v1/customers/:id` (Admin only, checks for transaction history)
- **Validation & Business Rules**: Customer name is required ($\ge 2$ characters). Deletion returns HTTP 400 if invoices or ledger entries exist.
- **Implementation Status**: **[IMPLEMENTED AND VERIFIED]**

---

### 2.6 Module 6: Counter Sales Billing & GST Pricing Engine
- **Backend Location**: `apps/backend/src/modules/billing/`
- **Frontend Location**: `apps/frontend/src/components/BillingView.tsx`
- **Purpose**: The core transactional engine of SUVARNA ERP, executing statutory jewellery pricing, making charge computations, old gold trade-in offsets, and dual layout invoice printing.
- **Problems Solved**: Solves the complex mathematical and statutory challenges of precious metal retail, eliminating pricing errors, tax penalties, and paper receipt bottlenecks.
- **Core Features**:
  - **Dynamic Item Pricing**:
    $$\text{Net Weight} = \text{Gross Weight} - \text{Stone Weight}$$
    $$\text{Metal Value} = \text{Net Weight} \times \text{Metal Rate Per Gram}$$
  - **Flexible Making Charges**: Calculates making charges as either `PER_GRAM` ($\text{Gross Weight} \times \text{Making Rate}$) or fixed lump sum.
  - **Gemstone Valuation**: Captures Indian gem varieties (Diamond, Ruby, Emerald, Sapphire, Pearl, Pukhraj, Moonga, AD/CZ), carat weight, and stone charges.
  - **Old Gold Trade-In Integration**:
    - Captures trade-in description, gross weight, melting/dust deduction, net fine weight, purity percentage, and valuation rate.
    - Statutory Compliance: Old gold deduction is applied as a monetary tender, leaving the 3% GST tax base intact.
  - **Statutory Indian GST Computation**: Calculates 3% GST split into 1.5% CGST + 1.5% SGST (or 3% IGST for interstate supplies).
  - **Multi-Version Invoice Revision**: Editing an invoice creates an immutable version snapshot in `SalesInvoiceHistory`.
  - **Staff Correction Requests**: Staff can submit formal correction requests with audit notes to Admin for bill corrections.
  - **Strict Bill Invalidation**: Soft-invalidation requiring a mandatory audit reason.
  - **Dual Layout Invoice Printing**:
    1. **A4 Statutory Tax Invoice**: Full layout featuring store GSTIN, customer PAN, HSN 7113, weight breakdown, making charges, old gold receipt, terms, and currency in Indian words.
    2. **80mm POS Thermal Receipt Slip**: Compact format optimized for thermal receipt printers at busy retail counters.
- **User Interactions**: Single-screen counter billing: select customer -> pick category & purity -> input gross & stone weights -> enter making charges -> attach old gold trade-in if applicable -> select payment tender (Cash/Card/UPI) -> click "Generate & Print Bill".
- **Database Models**: `SalesInvoice`, `SalesInvoiceItem`, `OldGoldExchangeItem`, `SalesInvoiceHistory`, `BillCorrectionRequest`, `PaymentReceipt`.
- **API Endpoints**:
  - `POST /api/v1/billing`
  - `GET /api/v1/billing`
  - `GET /api/v1/billing/:id`
  - `PUT /api/v1/billing/:id`
  - `POST /api/v1/billing/:id/invalidate` (Admin only)
  - `POST /api/v1/billing/:id/restore` (Admin only)
  - `POST /api/v1/billing/:id/correction-request`
  - `GET /api/v1/billing/correction-requests` (Admin only)
  - `PATCH /api/v1/billing/correction-requests/:id` (Admin only)
- **Validation & Business Rules**: At least one line item is required. Net weight and metal rate must be positive decimals. Transactions are wrapped in `prisma.$transaction`.
- **Implementation Status**: **[IMPLEMENTED AND VERIFIED]**

---

### 2.7 Module 7: Customer Ledger (Khata) & Statement Module
- **Backend Location**: `apps/backend/src/modules/ledger/`
- **Frontend Location**: `apps/frontend/src/components/CustomerLedgerModal.tsx`, `apps/frontend/src/components/CreateAdjustmentModal.tsx`
- **Purpose**: Provides an authoritative, double-entry financial ledger capturing every debit and credit transaction associated with a customer account.
- **Problems Solved**: Eliminates customer payment disputes, unrecorded store credits, and khata reconciliation mismatches.
- **Core Features**:
  - **Strict Double-Entry Semantics**:
    - Every sales invoice generates an immutable `SALE` debit.
    - Every monetary payment (Cash, Card, UPI) generates a `PAYMENT` credit.
    - Every old-gold trade-in generates an `OLD_GOLD` credit.
    - Every return generates a `RETURN` credit.
    - Every monetary refund generates a `REFUND` debit.
  - **Mathematical Balance Invariant**:
    $$\text{Running Balance}_t = \text{Running Balance}_{t-1} + \text{Debit}_t - \text{Credit}_t$$
  - **Admin Reconciliation Endpoint**: Diagnostic balance recalculator that audits every chronological ledger entry.
  - **Manual Ledger Adjustments**: Allows Admin to record manual debit/credit adjustments with mandatory justification remarks.
  - **CSV Statement Export**: Downloads customer account statements with CWE-1236 injection protection.
- **User Interactions**: From the customer list, clicking "View Ledger" opens the statement modal showing chronological entries, running balance, debit/credit badges, and export options.
- **Database Models**: `CustomerLedgerEntry`, `Customer`, `SalesInvoice`, `PaymentReceipt`, `Return`, `Refund`.
- **API Endpoints**:
  - `GET /api/v1/customers/:id/statement`
  - `GET /api/v1/customers/:id/ledger`
  - `GET /api/v1/customers/:id/statement/export`
  - `POST /api/v1/customers/:id/recalculate-balance` (Admin only)
  - `POST /api/v1/customers/:id/adjustments` (Admin only)
- **Validation & Business Rules**: Ledger entries are append-only. Modifying or deleting ledger records is forbidden; corrections require offsetting adjustment records.
- **Implementation Status**: **[IMPLEMENTED AND VERIFIED]**

---

### 2.8 Module 8: Jewellery Returns & Exchanges Module
- **Backend Location**: `apps/backend/src/modules/returns/`
- **Frontend Location**: `apps/frontend/src/components/ReturnsView.tsx`, `apps/frontend/src/components/CreateReturnModal.tsx`, `apps/frontend/src/components/ReturnDetailsModal.tsx`
- **Purpose**: Governs customer returns, item condition grading, return memos, and stock restitution.
- **Problems Solved**: Prevents fraudulent returns and inventory discrepancies by tying every return to a verified active sales invoice and tracking returned physical condition.
- **Core Features**:
  - Return memo generation (`RET-YYYY-NNNN`).
  - Pre-return invoice inspection (`GET /api/v1/invoices/:id/returnable`) verifying already returned vs. remaining eligible values.
  - Itemized return selection with physical condition audit (`INTACT`, `DAMAGED`, `ALTERED`, `SCRAP`).
  - Return reason classification: `DEFECTIVE`, `SIZE_FIT`, `CHANGED_MIND`, `DISSATISFIED`, `EXCHANGE_INTENT`, `BILLING_CORRECTION`, `OTHER`.
  - Automatic credit ledger posting to the customer's running balance.
- **User Interactions**: Staff enters the invoice number, selects items being returned, selects physical condition (e.g. *Intact* or *Scrap*), enters received weight, and submits the return memo.
- **Database Models**: `Return`, `ReturnItem`, `ReturnSequence`, `SalesInvoice`, `CustomerLedgerEntry`.
- **API Endpoints**:
  - `GET /api/v1/invoices/:id/returnable`
  - `POST /api/v1/returns`
  - `GET /api/v1/returns/:id`
  - `GET /api/v1/returns`
- **Validation & Business Rules**: Cannot return items from an invalidated invoice. Cumulative returned amount cannot exceed original item invoice amount.
- **Implementation Status**: **[IMPLEMENTED AND VERIFIED]**

---

### 2.9 Module 9: Monetary Refunds & Store Credit Settlement Module
- **Backend Location**: `apps/backend/src/modules/refunds/`
- **Frontend Location**: `apps/frontend/src/components/ProcessRefundModal.tsx`, `apps/frontend/src/components/SettleCreditModal.tsx`
- **Purpose**: Handles the financial settlement of authorized returns, enforcing strict mutual exclusivity between monetary payouts and store credit.
- **Problems Solved**: Eliminates cashier embezzlement risks and double-settlement bugs where a customer receives cash while also retaining store credit on their ledger.
- **Core Features**:
  - Mutually exclusive settlement pathways:
    1. **Monetary Refund**: Cash, UPI, or Card refund generating a dedicated voucher (`REF-YYYY-NNNN`). Posts a balancing `REFUND` debit to customer ledger.
    2. **Store Credit Settlement**: Formalizes the return credit on the customer's ledger for future jewellery purchases.
  - Restricted to `ADMIN` role for cash payouts.
  - Transaction reference number tracking (UTR, cheque number, or card slip).
- **User Interactions**: Admin opens an unsettled return memo, chooses "Issue Cash/UPI Refund" or "Settle as Store Credit", enters reference details, and confirms settlement.
- **Database Models**: `Refund`, `RefundSequence`, `Return`, `CustomerLedgerEntry`.
- **API Endpoints**:
  - `POST /api/v1/returns/:id/refund` (Admin only)
  - `POST /api/v1/returns/:id/credit` (Admin only)
  - `GET /api/v1/returns/:id/settlement`
  - `GET /api/v1/refunds/:id`
- **Validation & Business Rules**: Once settled, a return cannot be settled a second time (enforced via database unique constraint on `returnId`).
- **Implementation Status**: **[IMPLEMENTED AND VERIFIED]**

---

### 2.10 Module 10: Inventory & Specific Identification Tagging Module
- **Backend Location**: `apps/backend/src/modules/inventory/`
- **Frontend Location**: `apps/frontend/src/components/InventoryView.tsx`, `apps/frontend/src/components/InwardItemModal.tsx`, `apps/frontend/src/components/AdjustStockModal.tsx`
- **Purpose**: Manages tagged jewellery inventory, supplier inwarding, barcode tracking, and physical stock movements using Specific Identification Costing.
- **Problems Solved**: Replaces error-prone generic FIFO inventory with item-specific acquisition cost tracking (exact gold purchase rate + karigar making charges + gemstone cost).
- **Core Features**:
  - Item tag generation with unique barcode identifiers (e.g. `TAG-2026-0001`).
  - Specific identification acquisition cost tracking: `metalCostPerGram`, `makingChargeCost`, `stoneCost`, and `totalPurchaseCost`.
  - Real-time stock status tracking: `IN_STOCK`, `RESERVED`, `SOLD`, `RETURNED`, `DAMAGED`, `MELTED`.
  - Supplier Directory (`Supplier` model) tracking supplier GSTIN, PAN, and opening balances.
  - Comprehensive Stock Movement Audit Ledger (`StockMovement` model) tracking movement numbers (`STK-YYYY-NNNN`), timestamps, operator ID, and weight deltas.
  - Inventory Valuation CSV export with CWE-1236 injection defense.
- **User Interactions**: Staff inwards new items from suppliers using a modal dialog, views stock status filters, and scans or searches tagged items directly at the billing counter.
- **Database Models**: `InventoryItem`, `StockMovement`, `Supplier`, `Category`, `SalesInvoiceItem`.
- **API Endpoints**:
  - `POST /api/v1/inventory/items`
  - `GET /api/v1/inventory/items`
  - `GET /api/v1/inventory/items/by-code/:code`
  - `POST /api/v1/inventory/adjustments`
  - `GET /api/v1/inventory/summary`
  - `GET /api/v1/inventory/movements`
  - `GET /api/v1/inventory/export/valuation`
  - `POST /api/v1/inventory/suppliers`
  - `GET /api/v1/inventory/suppliers`
- **Validation & Business Rules**: Item codes must be globally unique. Gross and net weights must be positive. Selling a tagged item marks its status as `SOLD` and links the invoice ID.
- **Implementation Status**: **[IMPLEMENTED AND VERIFIED]**

---

### 2.11 Module 11: Operating Expenses & Overhead Tracking Module
- **Backend Location**: `apps/backend/src/modules/expenses/`
- **Frontend Location**: `apps/frontend/src/components/CreateExpenseModal.tsx`, embedded in `InventoryView.tsx` (Expenses tab)
- **Purpose**: Records day-to-day operational overheads to enable accurate net operating profit calculations.
- **Problems Solved**: Prevents jewellers from mistaking gross revenue for net income by capturing non-merchandise business expenses.
- **Core Features**:
  - Expense voucher numbering (`EXP-YYYY-NNNN`).
  - Standard expense categorization: `RENT`, `SALARIES`, `ELECTRICITY`, `MAINTENANCE`, `MARKETING`, `SECURITY`, `PACKAGING`, `MISC`.
  - Payment tender recording: Cash, UPI, Card, Bank Transfer.
  - Expense summary and category breakdown reporting across date ranges.
- **User Interactions**: Staff records an expense by clicking "Record Expense", picking a category (e.g. *Electricity*), entering amount, payee name, and payment mode.
- **Database Models**: `Expense`, `User`.
- **API Endpoints**:
  - `POST /api/v1/expenses`
  - `GET /api/v1/expenses`
  - `GET /api/v1/expenses/summary`
- **Validation & Business Rules**: Expense amount must be strictly greater than zero. Payee and description are validated via Zod.
- **Implementation Status**: **[IMPLEMENTED AND VERIFIED]**

---

### 2.12 Module 12: Specific Identification Profitability Module
- **Backend Location**: `apps/backend/src/modules/profitability/`
- **Frontend Location**: `apps/frontend/src/components/DashboardView.tsx` (Profitability Tab)
- **Purpose**: Computes exact financial margins by comparing realized sale prices against tagged acquisition costs and operating overheads.
- **Problems Solved**: Eliminates guesswork in retail jewellery profitability, providing true gross margins and net operating profit.
- **Core Features**:
  - **Specific Identification COGS**: Calculated directly from sold tagged items.
  - **Financial Metrics Breakdown**:
    $$\text{Gross Profit} = \text{Tracked Net Sales} - \text{COGS}$$
    $$\text{Gross Margin \%} = \left(\frac{\text{Gross Profit}}{\text{Tracked Net Sales}}\right) \times 100$$
    $$\text{Net Operating Result} = \text{Gross Profit} - \text{Total Operating Expenses}$$
  - Category-wise profitability ranking and monthly profitability trend curves.
  - Clear segregation between tracked sales (tagged items with recorded acquisition cost) and untracked sales (loose counter items).
- **User Interactions**: Store owners view real-time Gross Margin and Net Operating Result cards with date-preset filters (Today, This Month, Custom).
- **Database Models**: Queries `SalesInvoiceItem`, `InventoryItem`, `Expense`, `ReturnItem`.
- **API Endpoints**:
  - `GET /api/v1/profitability/summary`
  - `GET /api/v1/profitability/categories`
  - `GET /api/v1/profitability/trends`
- **Validation & Business Rules**: Returns and cancellations automatically adjust recognized revenue and reverse COGS.
- **Implementation Status**: **[IMPLEMENTED AND VERIFIED]**

---

### 2.13 Module 13: Customer Retention & CRM Engagement Module
- **Backend Location**: `apps/backend/src/modules/retention/`
- **Frontend Location**: `apps/frontend/src/components/RecordFollowUpModal.tsx`, embedded in `DashboardView.tsx` (Retention Tab)
- **Purpose**: Drives customer re-engagement by identifying lapsed high-value customers and managing outbound outreach campaigns.
- **Problems Solved**: Overcomes customer churn in cyclical retail jewellery purchasing (weddings, anniversaries, annual festivals).
- **Core Features**:
  - Lapsed customer detection based on configurable inactivity thresholds (default 60 days).
  - RFM (Recency, Frequency, Monetary) opportunity scoring without exposing raw customer PAN/Aadhaar on analytical screens.
  - Outreach logging: Phone Call, In-Store Visit, Direct Message, WhatsApp.
  - Follow-up classification: `LAPSED_REACTIVATION`, `ANNIVERSARY_GREETING`, `NEW_COLLECTION`, `CUSTOM_ORDER`.
  - Campaign conversion tracking: Tracks when an outreach contact results in a new sales invoice.
- **User Interactions**: Store owner clicks "Call Customer" from the lapsed customer list, records the conversation outcome, and monitors campaign conversion rates.
- **Database Models**: `CustomerFollowUp`, `Customer`, `SalesInvoice`, `User`.
- **API Endpoints**:
  - `POST /api/v1/retention/follow-up`
  - `GET /api/v1/retention/follow-ups`
  - `GET /api/v1/retention/campaign-performance`
- **Validation & Business Rules**: Contact date defaults to current timestamp; resulting invoice links provide direct attribution proof.
- **Implementation Status**: **[IMPLEMENTED AND VERIFIED]**

---

### 2.14 Module 14: Business Intelligence & Analytics Module
- **Backend Location**: `apps/backend/src/modules/analytics/`
- **Frontend Location**: `apps/frontend/src/components/DashboardView.tsx`
- **Purpose**: Provides high-level operational visibility, KPI tracking, revenue trends, category distributions, and business action recommendations.
- **Problems Solved**: Synthesizes complex sales, weight, and tax data into actionable managerial insights.
- **Core Features**:
  - Executive KPI Cards: Gross Sales Revenue, Total Discounts, Taxable Amount, 3% GST Breakdown, Net Sales Revenue, Old Gold Deductions, Net Revenue After Returns.
  - Physical Volume Tracking: Total net fine weight, gross weight, and stone weight sold in grams.
  - Interactive Revenue Trends: Daily and monthly bar/line charts with hover tooltips.
  - Category & Metal Share Distribution: Revenue share per metal purity (Gold 22K, 24K, 18K, Silver).
  - Payment Method Breakdown: Tenders collected via Cash, Card, and UPI.
  - Business Action Centre: Automated alerts for low inventory, high returns, and dormant customers.
  - Sales Register Export: RFC 4180 compliant CSV generator with CWE-1236 Formula Injection sanitization.
- **User Interactions**: Store owners filter by Date Presets (Today, Yesterday, Last 7 Days, This Month, Custom) and trigger instant CSV downloads for accounting audits.
- **Database Models**: Queries `SalesInvoice`, `SalesInvoiceItem`, `OldGoldExchangeItem`, `Return`, `PaymentReceipt`.
- **API Endpoints**:
  - `GET /api/v1/analytics/summary`
  - `GET /api/v1/analytics/categories`
  - `GET /api/v1/analytics/revenue-trends`
  - `GET /api/v1/analytics/payment-methods`
  - `GET /api/v1/analytics/monthly-performance`
  - `GET /api/v1/analytics/customer-retention`
  - `GET /api/v1/analytics/action-centre`
  - `GET /api/v1/analytics/export/sales-register`
- **Validation & Business Rules**: Inactive/invalidated invoices are excluded from valid revenue totals.
- **Implementation Status**: **[IMPLEMENTED AND VERIFIED]**


# SECTION 3: Complete Frontend Architecture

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


# SECTION 6: API Documentation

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


# SECTION 9: Authentication, Authorization and Security

SUVARNA ERP implements defense-in-depth security engineered for financial integrity, data privacy, and protection against web application attack vectors.

### 9.1 HMAC-SHA-256 Session Token Architecture
Rather than relying on opaque database sessions or stateless unencrypted tokens, SUVARNA utilizes a high-performance **HMAC-SHA-256 Signed Session Token** architecture implemented in `apps/backend/src/common/security/session.util.ts`:

1. **Token Structure**:
   $$\text{Session Token} = \langle\text{base64url(payload)}\rangle \mathbin{.} \langle\text{hex(HMAC-SHA-256(payload, secret))}\rangle$$
2. **Payload Fields**:
   ```json
   {
     "userId": "d7a8e52a-...",
     "email": "admin@jewellery.com",
     "role": "ADMIN",
     "createdAt": "2026-11-20T12:00:00.000Z"
   }
   ```
3. **Constant-Time Verification Against Timing Attacks**:
   Standard string comparison (`===`) is vulnerable to timing side-channel attacks where an attacker infers valid characters byte-by-byte based on CPU comparison duration. SUVARNA strictly enforces `crypto.timingSafeEqual`:
   ```typescript
   const providedBuf = Buffer.from(providedSigHex, 'hex');
   const expectedBuf = Buffer.from(expectedSigHex, 'hex');

   if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
     throw new Error('Invalid session signature: token has been tampered with');
   }
   ```
4. **Session Expiration**:
   Tokens enforce a strict 7-day lifespan (`SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000`). Expired tokens are rejected immediately.
5. **Production Secret Enforcement**:
   In `NODE_ENV=production`, `getSessionSecret()` verifies that `SESSION_SECRET` is defined and has a minimum length of 32 characters. If an insecure or default secret is detected, backend bootstrap aborts immediately.

### 9.2 HTTP-Only Cookie Configuration & CSRF Protection
The session token is delivered to the browser inside an HTTP-Only cookie named `session_id`:
```typescript
response.cookie('session_id', sessionId, {
  httpOnly: true,                               // Prohibits client-side JavaScript access (Mitigates XSS token theft)
  sameSite: 'lax',                              // Prevents Cross-Site Request Forgery (CSRF) on cross-origin navigations
  secure: process.env.NODE_ENV === 'production',// Enforces HTTPS-only transmission in production
  maxAge: 7 * 24 * 60 * 60 * 1000,              // 7-day cookie expiration
  path: '/',
});
```

### 9.3 Role-Based Access Control (RBAC)
Access control is implemented via NestJS decorators and guards:
- `@Roles(UserRole.ADMIN)`: Applied to sensitive operations (modifying store settings, altering daily metal rates, managing user accounts, authorizing monetary cash refunds, creating ledger adjustments, and deleting customers).
- `RolesGuard`: Inspects `context.getHandler()`, extracts required roles, and checks against the authenticated user attached to `request.user` by `AuthGuard`. Unauthorized requests receive `HTTP 403 Forbidden`.

### 9.4 CWE-1236: CSV Formula Injection Defense
A common and critical vulnerability in financial ERP systems is **CSV / Formula Injection (CWE-1236)**. If a malicious user registers a customer name as `=CMD|' /C calc'!A0` or `-50+10`, spreadsheet software (such as Microsoft Excel or LibreOffice Calc) will execute arbitrary formulas or operating system commands when the store owner opens an exported CSV register.

SUVARNA ERP eliminates this vulnerability across all CSV exports (`apps/backend/src/common/utils/csv.util.ts`):
```typescript
export function sanitizeCsvCell(cell: any): string {
  // Purely numeric strings (including legitimate negative amounts like "-50.00") are preserved
  const isPureNumber = /^-?\d+(\.\d+)?$/.test(str.trim());
  
  // Formula triggers: '=', '+', '-', '@', tab '\t', carriage return '\r'
  if (!isPureNumber && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`; // Neutralizes trigger by prepending single quote
  }

  // RFC 4180 Escaping: Wrap fields containing commas, quotes, or newlines
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
```

### 9.5 OWASP Top 10 Vulnerability Mitigation Matrix
| OWASP Vulnerability | Risk Scenario in Jewellery ERP | SUVARNA ERP Architectural Mitigation |
|---|---|---|
| **A01: Broken Access Control** | Cashier altering gold rates or store GSTIN | Enforced via `RolesGuard` checking `UserRole.ADMIN` on sensitive controllers. |
| **A02: Cryptographic Failures** | Plaintext password or session token theft | Passwords hashed using `bcryptjs` (10 rounds); sessions signed via HMAC-SHA-256 with constant-time equality check. |
| **A03: Injection (SQL & CSV)** | SQL injection or spreadsheet execution | Prisma ORM uses parameterized queries (zero raw string SQL concatenation); `sanitizeCsvCell` neutralizes formula injection. |
| **A05: Security Misconfiguration** | Weak dev secrets deployed to production | `session.util.ts` aborts server initialization in `production` if `SESSION_SECRET` is shorter than 32 characters. |
| **A07: Identification & Auth Failures** | Brute force or hijacked sessions | HTTP-Only cookies prevent XSS theft; accounts can be immediately deactivated via `isActive: false`. |

### 9.6 Environment Variables & Secrets Management
All secrets are injected at runtime via environment variables (`.env`). No sensitive credentials are hardcoded into source control:
- `PORT`: HTTP port for NestJS backend (Default: `3000`).
- `NODE_ENV`: Application mode (`development`, `production`, `test`).
- `DATABASE_URL`: PostgreSQL connection string with public schema parameter.
- `SESSION_SECRET`: Cryptographic secret key ($\ge 32$ chars in production) for HMAC signing.
- `CORS_ORIGIN`: Allowed frontend origin header (Default: `http://localhost:5173`).
- `PROD_PORT`: Host port mapped to production Nginx reverse proxy (Default: `8080`).

---

# SECTION 10: Payment and Transaction Processing

### 10.1 Step-by-Step Counter Billing & Transaction Lifecycle
The transaction workflow from customer arrival to final printed invoice follows a strict sequence:

```mermaid
flowchart TD
    Step1["1. Customer Identification<br>(Phone lookup or Quick-Add Modal)"] --> Step2["2. Item Line Selection<br>(Category, Purity, Weights, Stones)"]
    Step2 --> Step3["3. Real-Time Math Evaluation<br>(Net Weight × Today's Rate + Making + 3% GST)"]
    Step3 --> Step4{"4. Old Gold Trade-In?"}
    Step4 -- Yes --> Step5["5. Evaluate Trade-In<br>(Gross - Melting = Fine Wt × Purity Rate)"]
    Step4 -- No --> Step6["6. Finalize Payable<br>(Gross Total + GST - Old Gold Credit)"]
    Step5 --> Step6
    Step6 --> Step7["7. Tender Collection<br>(Cash / UPI / Card / Cheque / Store Credit)"]
    Step7 --> Step8["8. Execute Atomic Database Transaction<br>(prisma.$transaction)"]
    Step8 --> Step9["9. Dual Ledger Posting<br>(Debit: Invoice Total; Credit: Payment & Old Gold)"]
    Step9 --> Step10["10. Print Invoice<br>(A4 Statutory Tax Invoice or 80mm Thermal Slip)"]
```

### 10.2 Statutory Indian GST Calculations (HSN Code 7113)
Under Indian statutory tax law, manufactured jewellery falls under **HSN Code 7113** and is subject to a 3% Goods and Services Tax:
- **Intrastate Supplies**: Split equally into **1.5% CGST** (Central GST) and **1.5% SGST** (State GST).
- **Interstate Supplies**: Levied as **3.0% IGST** (Integrated GST).
- **Composite Supply Rule**: Making charges and stone charges form a composite supply with the precious metal; therefore, the entire value (Net Metal Value + Making Charges + Stone Value - Discounts) forms the taxable base subject to 3% GST.

### 10.3 The Old Gold Trade-In Compliance Mechanism
A frequent compliance error in generic retail software is deducting old gold from the invoice value before computing GST. Under Indian GST law, trading in old jewellery is a separate supply/settlement:
- **The SUVARNA Solution**:
  $$\text{Taxable Supply Value} = \sum (\text{Line Item Subtotals}) - \text{Discount}$$
  $$\text{Statutory GST (3\%)} = \text{Taxable Supply Value} \times 0.03$$
  $$\text{Gross Invoice Total} = \text{Taxable Supply Value} + \text{Statutory GST}$$
  $$\text{Net Monetary Payable by Customer} = \text{Gross Invoice Total} - \text{Old Gold Trade-In Allowance}$$
This guarantees that the jeweller remains 100% compliant during GST audits and tax filing.

### 10.4 Double-Entry Running Ledger Mathematics
Every customer maintains an authoritative financial ledger (`CustomerLedgerEntry`). The running balance represents the net amount owed by the customer to the shop (positive balance = customer owes store; negative balance = store owes customer credit):
$$\text{Running Balance}_t = \text{Running Balance}_{t-1} + \text{Debit}_t - \text{Credit}_t$$

| Business Event | Ledger Entry Type | Financial Effect | Mathematical Impact on Customer Balance |
|---|---|---|---|
| Customer creates an account with opening balance | `OPENING_BALANCE` | Customer initial debt or advance | +Debit (if debt) or -Credit (if advance) |
| Customer purchases jewellery on credit/invoice | `SALE` | Store provides goods on bill | $+\text{Debit}$ (Increases customer debt) |
| Customer pays cash, UPI, or card tender | `PAYMENT` | Customer settles account | $-\text{Credit}$ (Decreases customer debt) |
| Customer trades in old gold ornament | `PAYMENT` (Old Gold) | Old gold offsets bill | $-\text{Credit}$ (Decreases customer debt) |
| Customer returns an ornament | `RETURN` | Store acknowledges goods return | $-\text{Credit}$ (Reduces customer balance) |
| Store issues cash or UPI refund | `REFUND` | Store pays out currency | $+\text{Debit}$ (Restores ledger parity) |
| Store settles return as store credit | `CUSTOMER_CREDIT` | Formalizes store credit | Preserves credit for future purchases |
| Admin executes diagnostic correction | `ADJUSTMENT` | Offsetting correction record | $+\text{Debit}$ or $-\text{Credit}$ |

---

# SECTION 11: System Architecture & Workflow Diagrams

### 11.1 High-Level Modular Monolith Architecture
```mermaid
flowchart TD
    subgraph ClientBrowser ["Client Tier (Web Browser)"]
        SPA["React 18 SPA (Vite)"]
        PrintEngine["Dual Print Engine (A4 & 80mm)"]
        CSVEngine["CSV Export Downloader"]
    end

    subgraph ReverseProxyTier ["Reverse Proxy & Gateway Tier"]
        NginxProxy["Nginx Alpine Gateway (Port 80/8080)"]
    end

    subgraph BackendAppTier ["Application Tier (NestJS :3000)"]
        AuthGuard["Auth & Session Guard (HMAC-SHA-256)"]
        RolesGuard["Role-Based Access Guard (@Roles)"]
        
        subgraph FunctionalModules ["Modular Monolith Domains"]
            ModAuth["Auth Module"]
            ModSettings["Settings & Rates"]
            ModBilling["Billing & GST Engine"]
            ModLedger["Customer Khata Ledger"]
            ModInventory["Inventory & Tagging"]
            ModReturns["Returns & Refunds"]
            ModAnalytics["Analytics & BI Engine"]
            ModProfit["Profitability & COGS"]
        end
    end

    subgraph DatabaseTier ["Persistence Tier (PostgreSQL 16)"]
        PrismaClient["Prisma ORM Query Builder"]
        PostgresDB[("PostgreSQL 16 Database Engine")]
        AutoBackups["Automated Rotating Backups (.sql.gz)"]
    end

    SPA -->|"HTTP/HTTPS with Credentials"| NginxProxy
    NginxProxy -->|"Proxy /api/v1/*"| AuthGuard
    NginxProxy -->|"Serve Static Assets"| SPA
    AuthGuard --> RolesGuard
    RolesGuard --> FunctionalModules
    FunctionalModules --> PrismaClient
    PrismaClient --> PostgresDB
    PostgresDB -.->|"Nightly Dumps"| AutoBackups
```

### 11.2 Request Lifecycle & Security Gateway Flow
```mermaid
flowchart LR
    A["Client API Call"] --> B["Nginx Reverse Proxy"]
    B --> C["cookieParser() Middleware"]
    C --> D{"session_id Present?"}
    D -- No --> E["Throw 401 Unauthorized"]
    D -- Yes --> F["verifySession(token)"]
    F --> G{"HMAC Signature Valid?<br>(crypto.timingSafeEqual)"}
    G -- No --> H["Throw 401 Token Tampered"]
    G -- Yes --> I{"Session Expired?<br>(> 7 Days)"}
    I -- Yes --> J["Throw 401 Session Expired"]
    I -- No --> K["Fetch User from DB"]
    K --> L{"User Active?"}
    L -- No --> M["Throw 401 Account Inactive"]
    L -- Yes --> N["Attach req.user & Check RolesGuard"]
    N --> O["Execute Controller & Service Logic"]
```

### 11.3 Counter Billing & Dual Settlement Transaction Flow
```mermaid
flowchart TD
    Start(["Start New Bill"]) --> SelectCust["Select or Create Customer"]
    SelectCust --> AddItems["Add Jewellery Items (Category, Purity, Weights, Making)"]
    AddItems --> CheckOldGold{"Old Gold Trade-In?"}
    CheckOldGold -- Yes --> InputOldGold["Enter Old Gold Description, Fine Wt, Rate"]
    CheckOldGold -- No --> CalcTotal["Calculate Statutory 3% GST & Net Payable"]
    InputOldGold --> CalcTotal
    CalcTotal --> Tender["Select Payment Mode (Cash, UPI, Card)"]
    Tender --> TxBegin["BEGIN prisma.$transaction"]
    TxBegin --> CreateInv["Insert SalesInvoice & SalesInvoiceItems"]
    CreateInv --> InsertOldGold["Insert OldGoldExchangeItem (if any)"]
    InsertOldGold --> UpdateStock["Update InventoryItem Status = SOLD"]
    UpdateStock --> PostDebit["Post CustomerLedgerEntry (Type: SALE, Debit)"]
    PostDebit --> PostCredit["Post CustomerLedgerEntry (Type: PAYMENT, Credit)"]
    PostCredit --> UpdateCustBal["Update Customer currentBalance"]
    UpdateCustBal --> TxCommit["COMMIT Transaction"]
    TxCommit --> PrintInvoice["Print A4 Tax Invoice / 80mm Slip"]
```

### 11.4 Inventory Tagging, Costing & COGS Flow
```mermaid
flowchart LR
    Inward["Inward Tagged Item<br>(TAG-YYYY-NNNN)"] --> RecordCosts["Record Metal Cost/Gram +<br>Making Cost + Stone Cost"]
    RecordCosts --> StockReady["Status: IN_STOCK<br>Log PURCHASE_INWARD"]
    StockReady --> CounterSale["Sold on Counter Invoice"]
    CounterSale --> StockSold["Status: SOLD<br>Log SALE_OUTWARD"]
    StockSold --> RecordCOGS["Record CostOfGoodsSold on Item"]
    RecordCOGS --> MarginCalc["Compute True Gross Margin<br>(Net Sale - COGS)"]
```

### 11.5 Customer Ledger & Return Settlement Flow
```mermaid
flowchart TD
    CustReturn["Customer Returns Item"] --> CheckInv["Verify Active Invoice & Eligibility"]
    CheckInv --> ConditionGrading["Inspect Condition (Intact, Scrap)"]
    ConditionGrading --> GenReturnMemo["Generate Return Memo (RET-YYYY-NNNN)"]
    GenReturnMemo --> PostReturnCredit["Post CustomerLedgerEntry (Type: RETURN, Credit)"]
    PostReturnCredit --> SettlementChoice{"Settlement Method?"}
    SettlementChoice -- Monetary Refund --> CashRefund["Admin Issues Cash/UPI Refund<br>(REF-YYYY-NNNN)"]
    CashRefund --> PostRefundDebit["Post CustomerLedgerEntry (Type: REFUND, Debit)"]
    SettlementChoice -- Store Credit --> SettleCredit["Formalize Customer Credit<br>(Status: CREDITED)"]
    PostRefundDebit --> BalanceReconciled["Ledger Balance Invariant Maintained"]
    SettleCredit --> BalanceReconciled
```

---

# SECTION 12: Hosting, Cloud Computing and DevOps

### 12.1 Development vs. Production Infrastructure
- **Local Development**:
  - Backend runs via `nest start --watch` (Hot reload on port 3000).
  - Frontend runs via `vite` (Hot module replacement on port 5173).
  - Database runs in local Docker Compose (`jewellery_erp_postgres`, PostgreSQL 16 on port 5432).
- **Production Architecture (`docker-compose.prod.yml`)**:
  - Packages the entire application into three isolated Docker containers joined via an internal bridge network (`suvarna_network`).
  - Container 1: `suvarna_postgres_prod` (PostgreSQL 16 Alpine with internal healthcheck).
  - Container 2: `suvarna_backend_prod` (NestJS running under unprivileged user `node` on port 3000).
  - Container 3: `suvarna_frontend_prod` (Nginx Alpine delivering compiled SPA assets and reverse-proxying API traffic on port 80/8080).

### 12.2 Multi-Stage Dockerfile Engineering
1. **Backend Dockerfile (`apps/backend/Dockerfile`)**:
   - *Stage 1 (Builder)*: Uses `node:20-alpine`, installs workspace dependencies, compiles shared package (`@jewellery-erp/shared`), runs `npx prisma generate`, and compiles NestJS TypeScript via `npm run build`.
   - *Stage 2 (Runner)*: Copies only production dependencies and compiled artifacts. Drops root privileges using `USER node` (UID 1000) to adhere to the principle of least privilege. Includes a Docker healthcheck querying `/api/v1/auth/me`.
2. **Frontend Dockerfile (`apps/frontend/Dockerfile`)**:
   - *Stage 1 (Builder)*: Uses `node:20-alpine`, compiles `@jewellery-erp/shared`, and builds static assets via `vite build` into `dist/`.
   - *Stage 2 (Runner)*: Uses `nginx:alpine`, copies custom `nginx.conf`, and deploys compiled HTML/JS/CSS assets into `/usr/share/nginx/html`.

### 12.3 Automated Database Backup & Disaster Recovery Scripts
The repository includes production-ready automated backup runbooks located in `scripts/`:

1. **PowerShell Backup Script (`scripts/backup.ps1`)**:
   - Detects whether PostgreSQL is running inside the Docker container (`jewellery_erp_postgres`) or natively via `pg_dump`.
   - Executes `pg_dump` with exit code verification.
   - Saves timestamped dumps to `backups/backup_jewellery_erp_YYYY-MM-DD_HHMMSS.sql`.
   - Implements a rolling 14-day retention policy, automatically purging backups older than 14 days.
2. **Bash Backup Script (`scripts/backup.sh`)**:
   - Linux cron-compatible script executing daily at 2:00 AM.
3. **Disaster Recovery Scripts (`restore.ps1` & `restore.sh`)**:
   - Prompts for explicit `'RESTORE'` confirmation (unless `-Force` / `-y` is passed), supports `.sql` and `.sql.gz` files, and restores via the Docker PostgreSQL container or host `psql`.

### 12.4 Cloud Computing Readiness & Recommended Deployment Roadmap
| Cloud Platform | Recommended Service Architecture | Suitability for SUVARNA ERP |
|---|---|---|
| **AWS (Amazon Web Services)** | EC2 (t4g.small / t4g.medium) + AWS RDS for PostgreSQL (db.t4g.micro) + CloudFront | Enterprise Tier: Automated multi-AZ database failover, daily snapshots, and static CDN acceleration. |
| **DigitalOcean / Hetzner** | Basic Droplet (2 vCPU, 4GB RAM) with Docker Compose | SME Tier: Highly cost-effective ($12–$24/month) single-instance deployment for independent jewellers. |
| **Google Cloud Platform (GCP)**| Cloud Run (Serverless containers) + Cloud SQL for PostgreSQL | Serverless Tier: Zero server management, autoscaling to zero during non-store hours. |


# SECTION 13: AI Integration

### 13.1 Current Codebase Audit: AI Implementation Status
- **Current Status**: **[NOT IMPLEMENTED]** in active production code.
- **Audit Findings**: A rigorous inspection of the repository confirms that no machine learning models, OpenAI/Gemini API calls, LangChain pipelines, or vector databases (e.g. pgvector, Pinecone) are currently linked in `package.json` or backend services. All existing analytical calculations in `AnalyticsModule` and `ProfitabilityModule` use deterministic SQL aggregations and pure TypeScript mathematics.

### 13.2 Practical Proposed AI Feature 1: Predictive Bullion Price Forecasting & Hedging Advisory
- **Feature Name**: *SuvarnaBullion Predict* — AI-Powered 7-Day Gold & Silver Price Volatility Forecaster.
- **Business Need**: Retail jewellers face severe margin risks when purchasing gold inventory right before market dips or failing to hedge stock before major bullion price surges.
- **Implementation Approach**:
  - Integrate a time-series forecasting model using **Prophet** or a Bidirectional **LSTM (Long Short-Term Memory)** neural network.
  - Ingest public historical bullion market data (Multi Commodity Exchange - MCX India, London Bullion Market Association - LBMA, and USD/INR currency exchange rates).
  - Train the model to forecast a 7-day probabilistic price band (e.g. "Gold 22K expected to rise by 1.8% ahead of Dhanteras").
  - Provide store owners with automated inventory re-order alerts: *"Optimal time to inward 22K raw gold inventory before anticipated price surge."*

### 13.3 Practical Proposed AI Feature 2: Computer Vision Jewellery Tagging & Visual Similarity Search
- **Feature Name**: *SuvarnaVision* — Automated Visual Tagging & Catalogue Identification.
- **Business Need**: Inwarding jewellery ornaments requires manual entry of design styles, metal colors, stone types, and categories. Staff frequently mistype or use inconsistent descriptions.
- **Implementation Approach**:
  - Deploy a fine-tuned **Vision Transformer (ViT)** or **CLIP (Contrastive Language-Image Pretraining)** model trained on Indian jewellery styles (Kundan, Polki, Temple, Meenakari, Solitaire).
  - At the counter or inwarding desk, the cashier captures a high-resolution photograph of the ornament using an attached USB macro camera.
  - The model automatically classifies category (*Bangle*), design style (*Antique Temple Work*), stone setting (*Ruby + Emerald Cubic Zirconia*), and generates an automated description.
  - Allows customers to show a photo on their smartphone to instantly search store stock for visually similar ornaments.

### 13.4 Practical Proposed AI Feature 3: Conversational Voice Billing & WhatsApp Customer Concierge
- **Feature Name**: *SuvarnaAssist* — Natural Language Billing Assistant & Automated WhatsApp Outreach.
- **Business Need**: Counter staff at busy Indian jewellery stores often struggle with keyboard data entry while simultaneously conversing with customers in regional languages (Hindi, Marathi, Gujarati, Telugu, Tamil).
- **Implementation Approach**:
  - Deploy an on-device Speech-to-Text model (OpenAI Whisper or Google Speech-to-Text) with regional language support.
  - The cashier simply speaks into a counter microphone: *"Do tola 22 karat gold necklace with ten gram making charge for Ramesh Bhai."*
  - An LLM-powered function-calling agent parses the utterance into structured JSON matching `CreateSalesInvoiceItemSchema` and auto-populates the billing draft.
  - Integrates with WhatsApp Business API to automatically dispatch personalized festival greeting messages, digital PDF tax bills, and anniversary promotions to lapsed customers identified by the CRM module.

---

# SECTION 14: Testing, Debugging and Maintenance

### 14.1 Testing Framework & Methodology
SUVARNA ERP employs **Vitest 1.6.0** as its unified test runner, coupled with **Supertest 7.0.0** for HTTP assertions and `@nestjs/testing` for compiling modular dependency-injected test applications.

### 14.2 Comprehensive Test Suite Breakdown (32 Suites, 301 Tests)
The test suite achieves a **100% pass rate** across 301 automated test cases verifying financial math, security invariants, controller endpoints, and full PostgreSQL integration workflows:

| Test Domain | Test Files | Tests | Verification Focus | Pass Rate |
|---|---|:---:|---|:---:|
| **Billing Math & GST** | `billing.calculator.spec.ts`<br>`billing.service.spec.ts` | 33 | Gross/net weight subtraction, making charge math (fixed & per-gram), stone valuations, 3% GST computation, old gold trade-in deduction, tola rate conversion (11.6638g). | 100% |
| **Ledger & Accounting** | `ledger.service.spec.ts`<br>`ledger.controller.spec.ts` | 26 | Running balance invariants, debit/credit balance parity, prevent duplicate payments, statement balance reconciliation. | 100% |
| **Returns & Refunds** | `returns.service.spec.ts`<br>`refunds.service.spec.ts`<br>`returns.controller.spec.ts`<br>`refunds.controller.spec.ts` | 37 | Return memo numbering (`RET-YYYY-`), physical condition audits, mutual exclusivity between cash refund and customer store credit, prevention of double refunds. | 100% |
| **Inventory & Costing** | `inventory.service.spec.ts` | 7 | Tagged barcode generation (`TAG-YYYY-`), Specific Identification Costing, stock movement audit trail, status transitions (`IN_STOCK` to `SOLD`). | 100% |
| **Profitability & COGS** | `profitability.service.spec.ts` | 6 | Exact acquisition COGS deduction on sale, gross margin percentages, operating expense deduction, margin reversal on return. | 100% |
| **Analytics & Retention** | `analytics.service.spec.ts`<br>`analytics.controller.spec.ts`<br>`retention.service.spec.ts`<br>`export.spec.ts` | 29 | Date-preset filtering (today, yesterday, month), revenue trend aggregation, lapsed customer RFM scoring, sales register generation. | 100% |
| **Security & Utilities** | `session.security.spec.ts`<br>`csv.util.spec.ts`<br>`numberToWords.spec.ts` | 21 | HMAC-SHA-256 session token signing, constant-time verification against timing attacks, CWE-1236 CSV injection sanitization, Indian currency words converter. | 100% |
| **Core Master Modules** | `auth.service.spec.ts`<br>`categories.service.spec.ts`<br>`customers.service.spec.ts`<br>`expenses.service.spec.ts`<br>`settings.service.spec.ts` | 23 | Authentication, category uniqueness, customer deletion protection, operating expense categorization, metal rate updates. | 100% |
| **End-to-End Workflows** | `phase2-e2e.spec.ts`<br>`phase3-billing.e2e.spec.ts`<br>`phase4-1-integration.spec.ts`<br>`phase4-3-returns.spec.ts`<br>`phase4-4-settlement.spec.ts`<br>`phase4-6-adjustments.spec.ts`<br>`phase4-7-hardening.spec.ts`<br>`phase5-analytics.e2e.spec.ts`<br>`phase6-inventory.e2e.spec.ts`<br>`phase6-profitability-retention.e2e.spec.ts` | 119 | Multi-module transactional flows executed against live PostgreSQL instances verifying complete database consistency. | 100% |
| **Grand Total** | **32 Test Suites** | **301** | **Complete System Verification** | **100% Passed** |

### 14.3 Test Execution Commands
```bash
# Run the entire backend test suite
npm run test --workspace=backend

# Run a specific unit test file
npx vitest run apps/backend/src/common/security/session.security.spec.ts

# Run tests in interactive watch mode
npm run test:watch --workspace=backend

# Run frontend production build & typecheck
npm run build --workspace=frontend
```

### 14.4 Debugging & Maintenance Procedures
- **Database Migrations Check**: Validate that migrations are synchronized with `npx prisma migrate status`.
- **Log Monitoring**: Production logs are accessible via `docker compose -f docker-compose.prod.yml logs -f backend`.
- **Healthchecks**: Integrated Docker container healthchecks probe HTTP endpoints every 30 seconds (`curl -f http://localhost:3000/api/v1/auth/me`).

---

# SECTION 15: Performance and Scalability

### 15.1 Frontend Performance & Bundle Metrics
- **Vite Production Bundler**: Employs Rollup with dead-code tree-shaking and dynamic module splitting.
- **Bundle Metrics**:
  - `dist/index.html`: `0.54 kB` (Gzip: `0.37 kB`)
  - `dist/assets/index.css`: `40.38 kB` (Gzip: `7.51 kB` — Includes complete Tailwind design system and print rules)
  - `dist/assets/index.js`: `633.12 kB` (Gzip: `144.16 kB` — Transforms 1,586 modules)
- **Rendering Optimizations**: Heavy billing math is memoized via pure functions; large customer lists use server-side pagination (15–20 items per page) to prevent DOM bloat.

### 15.2 Backend Performance & Concurrency
- **Asynchronous Non-Blocking I/O**: Node.js event-loop architecture handles high-concurrency counter billing without thread exhaustion.
- **Prisma Connection Pooling**: Configured to manage database client connection pools efficiently, preventing connection exhaustion under simultaneous terminal requests.

### 15.3 Database Indexing & Query Optimizations
The PostgreSQL schema incorporates targeted B-Tree indexes on high-frequency query columns:
- `Customer`: `@@index([phone])` — Delivers sub-millisecond phone number lookups during counter billing.
- `DailyMetalRate`: `@@unique([rateDate])`, `@@index([rateDate])` — Instantaneous date-based rate resolution.
- `InventoryItem`: `@@index([itemCode])`, `@@index([status])`, `@@index([metalType, purity])` — Rapid barcode scanning and inventory filtering.
- `CustomerLedgerEntry`: `@@index([customerId, date])`, `@@index([customerId, status])` — Fast running balance reconciliation.
- `SalesInvoice`: `@@index([invoiceNumber])`, `@@index([invoiceDate])` — High-speed sales register generation.

### 15.4 Scalability Boundaries & Scale-Out Roadmap
- **Current Scalability Limit**: As a single-instance container, SUVARNA comfortably handles **50–100 concurrent billing counters** and up to **50,000 invoices per year** on a modest 2 vCPU / 4 GB RAM server.
- **Scale-Out Strategy for Large Chains (10+ Branches)**:
  1. *Stateless Backend Horizontally Scaled*: Deploy multiple NestJS backend containers behind an Nginx or AWS Application Load Balancer (ALB).
  2. *Distributed Redis Session Store*: Move session tokens from memory to an in-memory Redis cluster for seamless cross-instance session sharing.
  3. *PostgreSQL Read Replicas*: Route heavy analytics and reporting queries (`AnalyticsModule`) to a read-only database replica, reserving the primary database for counter billing transactions.

---

# SECTION 16: Business Model

### 16.1 Target Customer Segments
SUVARNA ERP targets the massive, underserved retail jewellery market across India and South Asia:
1. **Tier 2 & Tier 3 Independent Jewellers**: Family-owned retail stores (1–3 counters) operating on manual paper books or outdated desktop DOS/Windows software.
2. **Urban Standalone Showrooms**: Modern retail jewelers requiring fast GST invoicing, barcode tagging, and customer retention tools.
3. **Multi-Counter Family Jewellers**: Mid-sized stores with separate gold, silver, and diamond counters requiring consolidated ledger management.

### 16.2 Revenue Generation & Monetization Models
SUVARNA ERP can be commercialized through three complementary business models:

1. **SaaS Subscription Model (Cloud-Hosted)**:
   - *Starter Plan (₹1,499 / month or ₹14,999 / year)*: Single counter, cloud-hosted, unlimited invoices, customer ledger, basic analytics.
   - *Professional Plan (₹2,999 / month or ₹29,999 / year)*: Up to 5 concurrent counter terminals, specific identification inventory tagging, profit analytics, customer retention CRM, and automated daily cloud backups.
2. **Perpetual License with Annual Maintenance (On-Premise)**:
   - *One-Time License Fee (₹45,000)*: Lifetime license installed on the store's local in-store server.
   - *Annual Maintenance Contract (AMC) (₹10,000 / year)*: Software updates, daily rate ticker updates, statutory GST compliance patches, and technical support.
3. **Value-Added FinTech & Messaging Services**:
   - *Transactional WhatsApp Packs*: ₹0.30 per automated digital tax invoice dispatched via WhatsApp.
   - *Hardware Bundling*: Packaged hardware sales (Barcode scanners, thermal receipt printers, electronic weighing scale serial interfaces).

---

# SECTION 17: In-Depth Competitor Analysis

SUVARNA ERP was engineered specifically because generic market ERPs fail to accommodate precious metal dynamics. Below is an exhaustive comparison against leading commercial competitors:

| Feature / Dimension | SUVARNA ERP (Our System) | TallyPrime | Zoho Inventory / Books | Odoo (Community / Ent.) | Specialized Softwares (WinGold / Wings) |
|---|---|---|---|---|---|
| **Primary Domain Focus** | Dedicated Indian Jewellery Retail | Generic Financial Accounting | Generic SME Retail & E-Commerce | Generic Open-Source Modular ERP | Legacy Indian Jewellery Desktop Software |
| **Technology Architecture** | Modern Web Modular Monolith (React 18 + NestJS + Postgres) | Proprietary C++ Desktop Windows Binary | Multi-Tenant Cloud Web SaaS | Python / PostgreSQL Modular Framework | Legacy Windows Desktop (VB6 / .NET / FoxPro) |
| **Intraday Metal Rate Ticker** | **Built-in Native Feature** (24K, 22K, 18K, Silver/gram) | Requires expensive 3rd-party custom TDL module | **Not Available** (Static item price only) | Requires custom Python module development | Supported (Desktop only) |
| **Old Gold Trade-In Settlement** | **Native Dual Settlement** (Preserves statutory GST base) | Complex manual journal entry required | **Not Supported** (Treated as negative line item) | Not supported natively | Supported |
| **Making Charges Anatomy** | Native `PER_GRAM` or `FIXED` computation | Generic composite voucher required | Static markup percentage only | Generic manufacturing work orders | Supported |
| **Customer Khata (Ledger)** | Real-time double-entry with instant CSV export | Excellent double-entry ledgers | Good accounts receivable tracking | Good accounts receivable tracking | Good ledger tracking |
| **Specific Identification COGS**| **Built-in** (Tracks exact purchase gold rate + making) | Generic FIFO / Weighted Average only | FIFO / Moving Average | Standard FIFO / AVCO | Supported |
| **Deployment Flexibility** | Local Docker, VPS, or Cloud Web | Windows PC Only (Local LAN) | Cloud SaaS Only (Vendor Locked) | Cloud, VPS, or Local Linux/Windows | Local Windows PC Only |
| **User Interface & UX** | Modern Dark Navy UI, Fast Keyboard Shortcuts | Keyboard-heavy, legacy terminal text UI | Modern web UI, but multi-click slow billing | Cluttered generic enterprise UI | Outdated Windows 98/XP style forms |
| **Pricing / TCO** | Highly Cost-Effective Open Architecture | ₹18,000 - ₹54,000 one-time + annual TSS | ₹1,500 - ₹8,000 / month | Free community or $24/user/month | ₹40,000 - ₹1,50,000 high upfront cost |


# SECTION 18: Advantages, Limitations and Technical Challenges

### 18.1 Key Technical & Business Advantages
1. **Domain-Specific Mathematical Exactness**: Completely eliminates the manual spreadsheet errors jewellers experience when calculating 3% GST, making charges, and old gold trade-ins.
2. **Statutory Tax Integrity**: Isolates old gold trade-in credits from the taxable supply base, ensuring total compliance with Indian GST audits under HSN 7113.
3. **Double-Entry Financial Immutability**: Customer ledger transactions are append-only. No operator can delete or tamper with historical customer debt or credit.
4. **Specific Identification Profitability**: Provides true gross and net margins by deducting exact piece-level acquisition costs rather than relying on misleading average-cost assumptions.
5. **Robust Security Engineering**: Cryptographic HMAC-SHA-256 session tokens with constant-time verification eliminate timing attacks; CWE-1236 sanitization neutralizes formula injection in CSV exports.
6. **Zero Vendor Lock-In**: Open modular monolith built on standard open-source technologies (PostgreSQL, Node.js, React, Docker).

### 18.2 Current Limitations & Architectural Boundaries
1. **Single Currency & Tax Regime**: Built specifically for Indian Rupees (`INR`) and Indian GST (CGST/SGST/IGST). Multi-currency or international VAT systems are not supported in the current version.
2. **Single Store Instance**: Engineered for independent or single-location jewellery stores rather than multi-warehouse global luxury retail chains.
3. **Manual Hallmarking (HUID) Verification**: Captures HUID numbers and purity karats on line items, but does not yet connect via automated API to the Bureau of Indian Standards (BIS) online portal.
4. **Local Hardware Tenders**: Payment receipts record cash/UPI/card transactions manually; live API integration with payment gateways (e.g. Razorpay) is not currently implemented.

### 18.3 Engineering Challenges Overcome During Development
1. **Elimination of Floating-Point Rounding Errors**: JavaScript floating-point arithmetic ($0.1 + 0.2 = 0.30000000000000004$) causes disastrous compounding errors in high-value bullion retail. The database schema strictly enforces `Decimal(12, 3)` for weights and `Decimal(12, 2)` for currency, paired with deterministic mathematical rounding utilities (`roundCurrency` and `roundWeight`).
2. **Dual Print Layout Isolation**: Supporting both wide A4 statutory tax invoices and 80mm compact thermal rolls in a single React SPA required careful `@media print` CSS styling, isolating print containers and suppressing web application navigation elements.
3. **Multi-Version Invoice Auditing**: Implementing invoice editing without violating legal accounting rules was solved by creating `SalesInvoiceHistory`, which archives full immutable JSON snapshots of superseded invoice revisions before modifications are persisted.

---

# SECTION 19: Future Strategic Enhancements

Below are 10 concrete, practical future enhancements designed to expand SUVARNA ERP into an enterprise retail platform:

1. **WhatsApp & SMS Digital Bill Dispatch**:
   - *Description*: Automatically generate and send a branded PDF tax invoice directly to the customer's WhatsApp number upon bill finalization.
   - *Implementation*: Integrate Meta WhatsApp Cloud API via a dedicated NestJS notification worker.
   - *Benefit*: Reduces paper receipt printing costs by 70% and enhances modern customer experience.
2. **Serial Port Weighing Scale Integration**:
   - *Description*: Direct hardware integration reading weights from digital precision scales via Web Serial API or serial COM port.
   - *Implementation*: Utilize the W3C Web Serial API in Chrome to read gross and stone weights directly into `BillingView.tsx`.
   - *Benefit*: Completely eliminates human weighing scale input errors and cashier fraud.
3. **Thermal Barcode / QR Tag Label Printing**:
   - *Description*: Direct printing of small jewellery butterfly tags with QR codes and barcodes on dedicated thermal label printers (Zebra / TSC).
   - *Implementation*: Generate ZPL (Zebra Programming Language) or TSPL commands directly from `InwardItemModal.tsx`.
   - *Benefit*: Enables 1-second barcode scanning during counter billing.
4. **Multi-Branch Inventory Transfer & Consolidated Warehousing**:
   - *Description*: Allow jewellery businesses with multiple branches to transfer stock between showrooms.
   - *Implementation*: Add `Branch` and `StockTransfer` models with transit tracking and approval workflows.
   - *Benefit*: Optimizes stock utilization across retail showrooms.
5. **Karigar (Goldsmith) Job-Work & Wastage Management**:
   - *Description*: Track raw bullion issued to karigars, monitor manufacturing wastage (*Khad* / *Ghat*), and reconcile finished jewellery.
   - *Implementation*: Develop a dedicated Karigar Ledger module tracking pure metal weights issued vs. returned.
   - *Benefit*: Eliminates gold loss during custom ornament manufacturing.
6. **Direct BIS Hallmarking (HUID) API Verification**:
   - *Description*: Automated validation of 6-digit alphanumeric Hallmarking Unique Identification (HUID) numbers against the BIS database.
   - *Implementation*: Connect backend to the National Informatics Centre (NIC) / BIS public portal API.
   - *Benefit*: Guarantees authentic hallmark compliance on every piece sold.
7. **Offline-First Counter Billing (PWA & IndexedDB)**:
   - *Description*: Allow cashiers to continue drafting and printing bills even if the local store internet disconnects.
   - *Implementation*: Convert frontend into a Progressive Web App (PWA) using Service Workers and IndexedDB client caching.
   - *Benefit*: Ensures zero counter downtime during internet outages.
8. **Customer Gold Savings Scheme (Chit Fund / Bachat Gat) Module**:
   - *Description*: Manage monthly gold accumulation schemes (e.g. 11-month installment plans where the jeweller contributes the 12th month).
   - *Implementation*: Add installment schedules, automatic payment reminders, and maturity redemption billing.
   - *Benefit*: Generates predictable monthly working capital for the store.
9. **Biometric Authorization for High-Value Cash Refunds**:
   - *Description*: Require biometric fingerprint verification on USB scanners before cash refunds exceeding ₹10,000 can be disbursed.
   - *Implementation*: Connect WebAuthn or vendor biometric SDK to `RefundsController`.
   - *Benefit*: Completely prevents unauthorized staff cash theft.
10. **AI Bullion Price Forecasting & Hedging Advisory**:
    - *Description*: Predictive ML engine forecasting short-term bullion price trends.
    - *Implementation*: Python microservice running an LSTM neural network analyzing MCX India historical data.
    - *Benefit*: Protects retail jewellers against sudden precious metal inventory devaluation.

---

# SECTION 20: Project UI Screens & Visual Evidence Catalog

This catalog details the 12 primary user interface screens of SUVARNA ERP, structured specifically to guide the preparation of the **15–20-slide PowerPoint presentation**:

| # | Screen Name | Component File | Key Elements & Information Displayed | Recommended PPT Slide Placement |
|---|---|---|---|---|
| 1 | **Session Login Screen** | `LoginForm.tsx` | Minimalist dark navy login card, email & password inputs, role-based session initialization, error alerts. | **Slide 5: Architecture & Security** |
| 2 | **Executive BI Dashboard** | `DashboardView.tsx` | Real-time sales velocity, KPI metric cards, date-preset filters (Today, Month), live metal tickers, net revenue after returns. | **Slide 2: Application Overview & Features** |
| 3 | **Precious Metal Rates Header** | `MetalRateTicker.tsx` | Sticky top ticker displaying Gold 24K, 22K (916), 18K, and Silver rates per gram and per tola with live status indicators. | **Slide 4: Domain Features & Pricing Engine** |
| 4 | **Counter Sales Billing Engine** | `BillingView.tsx` | Customer autocomplete, item entry grid, gross/net weight calculators, making charge mode, real-time 3% GST calculation. | **Slide 7: Core Billing & Invoicing Engine** |
| 5 | **Old Gold Trade-In Evaluation** | `BillingView.tsx` | Old gold trade-in modal capturing gross weight, melting deduction, net fine weight, purity %, and valuation rate. | **Slide 8: Dual Settlement & Old Gold Economics** |
| 6 | **Statutory A4 Tax Invoice** | `BillingView.tsx` | Statutory print layout with store GSTIN, customer PAN, HSN 7113, 1.5% CGST + 1.5% SGST, old gold credit, Indian words. | **Slide 9: Statutory Compliance & Invoicing** |
| 7 | **80mm POS Thermal Slip** | `BillingView.tsx` | High-contrast thermal receipt layout optimized for 80mm counter receipt printers. | **Slide 9: Statutory Compliance & Invoicing** |
| 8 | **Customer Khata Running Ledger** | `CustomerLedgerModal.tsx` | Chronological running ledger table, explicit `DEBIT` and `CREDIT` entries, balance invariant check, CSV export button. | **Slide 10: Customer Ledger & Accounting** |
| 9 | **Jewellery Returns & Condition Audit**| `ReturnsView.tsx` | Return memo list, invoice eligibility verification, condition grading (`INTACT`, `DAMAGED`, `SCRAP`), settlement status. | **Slide 11: Returns, Refunds & Settlements** |
| 10 | **Tagged Inventory & Movements** | `InventoryView.tsx` | Barcode item grid (`TAG-YYYY-`), Specific Identification Costing, status filter (`IN_STOCK`, `SOLD`), stock movements log. | **Slide 12: Specific Inventory Costing** |
| 11 | **Profitability & Net Margins** | `DashboardView.tsx` | True Gross Margin cards, specific acquisition COGS deduction, operating overhead breakdown, net operating profit. | **Slide 13: Financial Analytics & Profitability** |
| 12 | **Store Settings & Daily Rates** | `SettingsView.tsx` | Shop branding configuration, GST parameters, bank IFSC details, daily metal rate updates, historical rate archive. | **Slide 6: Administration & Configuration** |

---

# SECTION 21: Project Development History & Architectural Decisions

### 21.1 Incremental Phase Evolution
The project was engineered incrementally across six structured development phases:
- **Phase 1: Foundation & Security**: Established npm monorepo workspaces, PostgreSQL database container, Prisma ORM schema, NestJS backend, React frontend, and HMAC-SHA-256 session authentication.
- **Phase 2: Master Modules & Customers**: Implemented Business Settings, Category Master, Daily Metal Rates ticker, Customer Directory, and initial Khata running balance tracking.
- **Phase 3: Sales Billing & GST Engine**: Delivered the single-screen counter billing workflow, 3% GST computation under HSN 7113, old gold trade-in settlement, multi-version invoice revision, and dual layout printing.
- **Phase 4: Ledgers, Returns & Settlements**: Added immutable double-entry ledger statements, return memos with condition grading, monetary cash/UPI refunds, and diagnostic balance reconciliation.
- **Phase 5: Business Intelligence & Analytics**: Introduced executive KPI dashboards, revenue trend charts, category volume distributions, lapsed customer RFM detection, and CWE-1236 safe CSV exports.
- **Phase 6: Inventory Costing & CRM Intelligence**: Implemented Specific Identification Tagging (`TAG-YYYY-`), stock movements audit trail, operating expense tracking, true COGS margins, and customer retention CRM outreach logging.

### 21.2 Architectural Decision Records (ADRs)
1. **ADR 01: Why a Modular Monolith instead of Microservices?**
   - *Decision*: Adopt a single deployable modular monolith in an npm monorepo.
   - *Justification*: Retail jewellery stores require atomic transactional consistency across billing, stock decrements, and customer ledger postings. Distributed microservices introduce network latency, distributed transaction complexity (Saga patterns), and excessive infrastructure costs unsuited for small-to-medium enterprises.
2. **ADR 02: Why Prisma ORM over TypeORM or Raw SQL?**
   - *Decision*: Standardize on Prisma ORM 5.x.
   - *Justification*: Prisma generates fully type-safe TypeScript query clients derived directly from `schema.prisma`. It guarantees compile-time synchronization between database models and API DTOs, completely eliminates SQL injection vulnerabilities through automated query parameterization, and provides clean migration management.
3. **ADR 03: Why Specific Identification Costing over FIFO?**
   - *Decision*: Implement Specific Identification Costing for tagged jewellery.
   - *Justification*: High-value precious metal ornaments have unique acquisition costs (daily gold bullion rate on inward date + karigar making charges + certified diamond carat cost). Standard FIFO or weighted-average costing skews gross margins and produces inaccurate tax reporting.
4. **ADR 04: Why Active-Tab State Routing over React-Router?**
   - *Decision*: Use local active-tab routing in `App.tsx`.
   - *Justification*: Counter POS software functions as an operational console rather than a multi-page marketing website. Tab switching is instantaneous, prevents unnecessary full-page DOM unmounts, preserves draft billing state, and eliminates heavy routing dependencies.

---

# SECTION 22: Final Assignment Requirement Mapping

The following exhaustive mapping table proves that SUVARNA ERP satisfies every single one of the **18 mandatory topics** specified in the official college assignment:

| # | Exact Assignment Topic | Relevant Suvarna ERP Implementation | Codebase Evidence & File Paths | Additional Research Required | Suggested PPT Slide Placement | Implementation Status |
|:---:|---|---|---|---|---|:---:|
| **1** | **Introduction and Domain** | Jewellery Retail ERP engineered for Indian jewellers; handles volatile metal pricing, GST, and dual settlements. | `README.md`<br>`PROJECT_CONTEXT.md` | Indian jewellery retail market size ($80B+ industry). | **Slide 1**: Title & Project Intro<br>**Slide 3**: Domain & Problem Statement | **[IMPLEMENTED AND VERIFIED]** |
| **2** | **Application Overview** | Counter billing, old gold exchange, customer khata, tagged inventory, return memos, profitability, and BI. | `apps/backend/src/app.module.ts`<br>`apps/frontend/src/App.tsx` | Typical retail counter workflow times at peak festival hours. | **Slide 2**: Application Overview & Core Modules | **[IMPLEMENTED AND VERIFIED]** |
| **3** | **Server and Hosting** | Nginx reverse proxy (:80), NestJS backend (:3000), PostgreSQL 16 (:5432) in Docker Compose. | `docker-compose.prod.yml`<br>`DEPLOYMENT.md` | Cloud hosting comparison (AWS EC2/RDS vs DigitalOcean). | **Slide 5**: Server & Hosting Infrastructure | **[IMPLEMENTED AND VERIFIED]** |
| **4** | **Web Technologies** | React 18, TypeScript 5.4, Vite 5.2, Tailwind CSS 3.4, NestJS 10.3, Prisma 5.14, Node.js 20. | `package.json`<br>`apps/backend/package.json`<br>`apps/frontend/package.json` | Architectural benefits of TypeScript monorepos. | **Slide 4**: Full-Stack Technology Stack | **[IMPLEMENTED AND VERIFIED]** |
| **5** | **Services and APIs** | Local tender recording (Cash/UPI/Card); external live payment gateways & SMS intentionally excluded for store safety. | `apps/backend/src/modules/billing/`<br>`apps/backend/src/modules/refunds/` | Regulatory reasons why Indian jewelers settle card tenders on physical EDC terminals. | **Slide 8**: Services, APIs & Integrations | **[IMPLEMENTED AND VERIFIED]** |
| **6** | **Libraries and Tools** | Lucide React, Axios, Zod, bcryptjs, cookie-parser, Vitest, Supertest, Concurrently. | Root & Workspace `package.json` | Comparison between Vitest and legacy Jest runners. | **Slide 4**: Full-Stack Technology Stack | **[IMPLEMENTED AND VERIFIED]** |
| **7** | **Technical Features** | PostgreSQL ACID db, HMAC-SHA-256 tokens, RBAC, responsive dark UI, B-Tree indexing, CSV sanitization. | `apps/backend/prisma/schema.prisma`<br>`apps/backend/src/common/` | CWE-1236 formula injection vulnerability mitigation. | **Slide 6**: Technical Features & Performance | **[IMPLEMENTED AND VERIFIED]** |
| **8** | **System Architecture** | Modular Monolith architecture linking Client, Nginx Gateway, NestJS Modules, and PostgreSQL 16. | `README.md` (Architecture diagram)<br>`apps/backend/src/app.module.ts` | Microservices vs. Modular Monolith trade-offs in retail. | **Slide 5**: System Architecture Diagrams | **[IMPLEMENTED AND VERIFIED]** |
| **9** | **Payment & Transactions** | Statutory 3% GST (HSN 7113), Old Gold credit tender, Cash/Card/UPI tenders, Return vouchers. | `apps/backend/src/modules/billing/`<br>`apps/backend/src/modules/ledger/` | Indian GST Law on composite supplies of precious metals. | **Slide 7**: Counter Billing & Transaction Lifecycle | **[IMPLEMENTED AND VERIFIED]** |
| **10**| **DevOps & Cloud** | Multi-stage Dockerfiles (Node 20 Alpine, Nginx), non-root execution, automated backup scripts. | `apps/backend/Dockerfile`<br>`docker-compose.prod.yml`<br>`scripts/backup.ps1` | Production container hardening and disaster recovery. | **Slide 14**: DevOps, Docker & CI/CD | **[IMPLEMENTED AND VERIFIED]** |
| **11**| **AI Integration** | Not implemented in active code; 3 concrete proposed enhancements (Bullion Predictor, Vision Tagger, Voice Assistant). | Section 13 of documentation | Survey of ML models for price forecasting (LSTM/Prophet). | **Slide 15**: AI Integration & Future Vision | **[PROPOSED ENHANCEMENT]** |
| **12**| **Security and Privacy** | HMAC-SHA-256 session cookies, `crypto.timingSafeEqual`, bcrypt (10 rounds), CWE-1236 sanitization, RBAC. | `apps/backend/src/common/security/`<br>`apps/backend/src/common/utils/` | OWASP Top 10 web vulnerabilities defense strategies. | **Slide 13**: Security Architecture & Data Protection | **[IMPLEMENTED AND VERIFIED]** |
| **13**| **Testing & Maintenance** | Vitest 1.6, Supertest 7.0; 32 test suites with 301 passing tests (100% pass rate). | `apps/backend/src/**/*.spec.ts` | Unit vs. Integration vs. E2E test pyramid in enterprise apps. | **Slide 16**: Testing, QA & Maintenance | **[IMPLEMENTED AND VERIFIED]** |
| **14**| **Performance & Scale** | 633 kB JS bundle, PostgreSQL B-Tree indexes, async I/O, scale-out roadmap via Redis and Read Replicas. | `apps/frontend/vite.config.ts`<br>`apps/backend/prisma/schema.prisma` | Database indexing benchmarks for high-volume transactions. | **Slide 6**: Technical Features & Performance | **[IMPLEMENTED AND VERIFIED]** |
| **15**| **Business Model** | SaaS cloud subscriptions (₹1,499 - ₹2,999/mo), on-premise perpetual licenses (₹45,000 + AMC), WhatsApp messaging packs. | Section 16 of documentation | Indian Retail Software Market Monetization models. | **Slide 17**: Business Model & Market Strategy | **[EXTERNAL RESEARCH REQUIRED]** |
| **16**| **Competitor Analysis** | In-depth matrix comparing SUVARNA against TallyPrime, Zoho Inventory, Odoo, and WinGold. | Section 17 of documentation | Pricing and technical boundaries of commercial ERPs. | **Slide 18**: Competitor Analysis Matrix | **[EXTERNAL RESEARCH REQUIRED]** |
| **17**| **Advantages & Limits** | Domain math exactness, GST compliance, double-entry ledger; single-currency INR limit, no external API. | Section 18 of documentation | Practical operational challenges in small jewellery stores. | **Slide 19**: Advantages, Limitations & Challenges | **[IMPLEMENTED AND VERIFIED]** |
| **18**| **Future Enhancements** | 10 concrete features: WhatsApp receipts, weighing scale serial sync, thermal tag printing, multi-branch, AI forecasting. | Section 19 of documentation | Hardware protocols (W3C Web Serial API, ZPL thermal tags). | **Slide 20**: Future Roadmap & Conclusions | **[PROPOSED ENHANCEMENT]** |

---

# SECTION 23: Complete References, Official Documentation & Source URLs

1. **NestJS Framework Documentation**: NestJS Inversion of Control & Architecture Guide. [https://docs.nestjs.com](https://docs.nestjs.com)
2. **React Documentation**: React 18 Concurrent Rendering & State Hooks. [https://react.dev](https://react.dev)
3. **Prisma ORM Reference**: Prisma Schema, PostgreSQL Connectors & Client Transactions. [https://www.prisma.io/docs](https://www.prisma.io/docs)
4. **Vite Build Tool**: Rollup Bundling, ES Module Dev Server & Proxy Configuration. [https://vitejs.dev](https://vitejs.dev)
5. **Tailwind CSS Framework**: Utility-First Styling & Print Media Queries. [https://tailwindcss.com/docs](https://tailwindcss.com/docs)
6. **Central Board of Indirect Taxes and Customs (CBIC), India**: GST Rates and HSN Code Classification for Precious Metals and Articles of Jewellery (HSN 7113). [https://cbic-gst.gov.in](https://cbic-gst.gov.in)
7. **Bureau of Indian Standards (BIS)**: Guidelines for Gold and Silver Hallmarking and HUID Implementation. [https://www.bis.gov.in](https://www.bis.gov.in)
8. **OWASP Foundation**: OWASP Top 10 Web Application Security Risks (2021/2026). [https://owasp.org/Top10](https://owasp.org/Top10)
9. **Common Weakness Enumeration**: CWE-1236: Improper Neutralization of Formula Elements in CSV File. [https://cwe.mitre.org/data/definitions/1236.html](https://cwe.mitre.org/data/definitions/1236.html)
10. **Node.js Crypto Documentation**: Constant-Time Buffer Comparison via `crypto.timingSafeEqual`. [https://nodejs.org/api/crypto.html](https://nodejs.org/api/crypto.html)
11. **Vitest Documentation**: Next Generation Testing Framework. [https://vitest.dev](https://vitest.dev)
12. **Docker Documentation**: Multi-Stage Builds and Non-Root User Best Practices. [https://docs.docker.com/build/building/multi-stage/](https://docs.docker.com/build/building/multi-stage/)
13. **Zod Schema Validation**: TypeScript-First Schema Declaration and Validation. [https://zod.dev](https://zod.dev)
14. **PostgreSQL Documentation**: Decimal / Numeric Arbitrary Precision Arithmetic and B-Tree Indexing. [https://www.postgresql.org/docs/16/](https://www.postgresql.org/docs/16/)
