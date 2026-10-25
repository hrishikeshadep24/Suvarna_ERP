# SUVARNA ERP — Jewellery Enterprise Resource Planning System

![Status](https://img.shields.io/badge/Status-Production--Ready-success)
![Node](https://img.shields.io/badge/Node-v20%2B-blue)
![Database](https://img.shields.io/badge/Database-PostgreSQL%2016-blue)
![Architecture](https://img.shields.io/badge/Monorepo-npm%20workspaces-lightgrey)

SUVARNA ERP is a modern, full-stack Enterprise Resource Planning system specifically engineered for Indian retail and wholesale jewellery operations. Built on NestJS, Prisma ORM, PostgreSQL 16, React, Vite, and TypeScript.

---

## 💎 Key Domain Capabilities

### 1. Indian Jewellery Billing & Tax Invoicing
- **Statutory Tax Invoice**: Standard A4 print layout compliant with Indian GST laws for precious metals (HSN 7113).
- **80mm Thermal Receipt**: Compact POS receipt format optimized for 80mm thermal receipt printers.
- **GST Breakdown**: Precise 3% GST calculation (1.5% CGST + 1.5% SGST) across pure metal rates and making charges.
- **Amounts in Words**: Automatic Indian numbering system currency conversion (e.g. *INR Twelve Lakh Thirty-Three Thousand Only*).
- **Old Gold Trade-In**:
  - Direct integration into billing workflow.
  - Dedicated deduction line in customer settlement.
  - Indian GST statutory compliance: GST is calculated on full supply value of new jewellery; Old Gold is treated as credit settlement.
  - Automatic dual ledger posting (`SALE` debit and `OLD_GOLD` credit).

### 2. Customer Management & Financial Ledgers
- Complete customer profiles with Aadhaar/PAN tracking for high-value transactions.
- Running customer ledger balances with chronological debit/credit accounting.
- Direct customer statement exports to CSV with formula injection safeguards.

### 3. Inventory & Tagged Jewellery Tracking
- Item-level barcode/tag tracking for unique ornaments.
- Real-time stock valuation based on daily metal market rates.
- Inventory audit trails with strict non-destructive movement history.
- Inventory valuation export to CSV for auditing.

### 4. Returns, Exchanges & Settlements
- Itemized return processing for both jewellery and bullion.
- Settlement via store credit, exchange, or bank/cash refunds.
- Return memo tracking linked to original sales invoices.

### 5. Profitability & Business Intelligence
- True Cost of Goods Sold (COGS) and gross margin calculations.
- Shop expense categorization and net profit tracking.
- Retention intelligence: Customer visit cycles, dormant customer identification, and high-value customer analytics.
- Sales Register export with customizable date ranges.

---

## 🛡️ Enterprise Security Hardening

- **Cryptographic Session Tokens**:
  - HMAC-SHA-256 session token generation and verification.
  - Constant-time signature comparison using `crypto.timingSafeEqual` against timing side-channel attacks.
  - Minimum 32-character secret length enforcement for `SESSION_SECRET` in production.
- **CSV Formula Injection Defense (CWE-1236)**:
  - All CSV exports sanitize dynamic cell inputs starting with `=`, `+`, `-`, `@`, `\t`, `\r`.
  - Non-numeric formula payloads are neutralized with a leading single quote `'` and quoted according to RFC 4180.
- **Ledger Invariant Protection**:
  - Immutability of ledger history; zero destructive updates or hard deletes.
  - Transaction atomicity across invoice creation, stock deduction, and ledger entries.

---

## 🏗️ Architecture & Technology Stack

| Layer | Technology |
|---|---|
| **Monorepo** | npm Workspaces |
| **Backend** | NestJS, Prisma ORM, Class-Validator, Zod |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide Icons |
| **Shared** | `@jewellery-erp/shared` (Zod schemas, DTOs, TypeScript interfaces) |
| **Database** | PostgreSQL 16 (with connection pooling) |
| **Containerization** | Docker, Multi-stage Dockerfile, Nginx reverse proxy |

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Node.js >= 20.x
- PostgreSQL 16 (or Docker Desktop)

### Setup & Run

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment**:
   ```bash
   cp .env.example .env
   ```

3. **Start PostgreSQL**:
   ```bash
   docker compose up -d
   ```

4. **Run migrations & seed initial data**:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

5. **Start development servers**:
   ```bash
   # Concurrently starts both backend and frontend:
   npm run dev

   # Or individually:
   npm run dev --workspace=backend
   npm run dev --workspace=frontend
   ```

---

## 🧪 Testing & Verification

The test suite covers unit tests, calculation specifications, session security, CSV generation, and comprehensive end-to-end integration workflows:

```bash
# Run all backend tests (32 test suites, 301 tests)
npm test --workspace=backend

# Verify frontend types and production build
npm run build --workspace=frontend
```

---

## 💾 Disaster Recovery & Backups

SUVARNA ERP includes automated backup and restore scripts for Windows PowerShell and Linux Bash.

### Creating a Backup
```powershell
# Windows PowerShell
.\scripts\backup.ps1

# Linux / macOS Bash
./scripts/backup.sh
```
*Backups are saved to `backups/backup_jewellery_erp_<timestamp>.sql` and automatically retain the most recent 14 days.*

### Restoring from a Backup
```powershell
# Windows PowerShell
.\scripts\restore.ps1 -BackupFile "backups\backup_jewellery_erp_YYYY-MM-DD_HHMMSS.sql"

# Linux / macOS Bash
./scripts/restore.sh backups/backup_jewellery_erp_YYYY-MM-DD_HHMMSS.sql
```

For full production deployment instructions, see [DEPLOYMENT.md](DEPLOYMENT.md).
