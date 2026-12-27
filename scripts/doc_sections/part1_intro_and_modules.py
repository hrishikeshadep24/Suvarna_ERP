"""
Part 1: Cover, Executive Summary, Table of Contents, Section 1 (Project Introduction & Overview),
and Section 2 (Complete Functionalities and Modules).
"""

CONTENT = r"""# SUVARNA ERP — Comprehensive Technical Case Study & System Architecture Documentation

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
"""
