"""
Part 4: Authentication, Authorization & Security (Section 9), Payment and Transaction Processing (Section 10),
System Architecture & Workflows (Section 11), and Hosting, Cloud Computing & DevOps (Section 12).
"""

CONTENT = r"""# SECTION 9: Authentication, Authorization and Security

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
"""
