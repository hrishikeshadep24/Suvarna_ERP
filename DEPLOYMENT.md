# SUVARNA ERP — Production Deployment Guide

This guide details the steps required to deploy SUVARNA ERP in a production environment using Docker Compose, multi-stage builds, and Nginx.

---

## 🏛️ Production Architecture

```
                       ┌──────────────────────────────┐
                       │   Client Web Browser         │
                       └──────────────┬───────────────┘
                                      │ Port 80 (HTTP)
                                      ▼
                       ┌──────────────────────────────┐
                       │   Nginx Reverse Proxy        │
                       │   (Frontend Container)       │
                       └──────┬───────────────────────┘
                              │
               ┌──────────────┴──────────────┐
               │ Static SPA Assets           │ /api/v1/* (Proxy Pass)
               ▼                             ▼
   ┌──────────────────────┐    ┌──────────────────────────────┐
   │ React Production SPA │    │ NestJS Backend Container     │
   │ (dist/index.html)    │    │ (Port 3000, Non-root node)   │
   └──────────────────────┘    └──────────────┬───────────────┘
                                              │ Port 5432
                                              ▼
                               ┌──────────────────────────────┐
                               │ PostgreSQL 16 Database       │
                               │ (Volume-persisted Storage)   │
                               └──────────────────────────────┘
```

---

## 📋 Prerequisites

1. **Docker Engine**: Version 24.0 or newer.
2. **Docker Compose**: Compose V2 (`docker compose`).
3. **Hardware Requirements**:
   - Minimum: 2 vCPU, 4 GB RAM, 20 GB SSD.
   - Recommended: 4 vCPU, 8 GB RAM, 50 GB SSD.
4. **Operating System**: Linux (Ubuntu 22.04 LTS / Debian 12 / RHEL 9) or Windows Server 2022.

---

## ⚙️ Environment Configuration

Create a production `.env` file in the root directory:

```bash
# Database Configuration
POSTGRES_USER=suvarna_admin
POSTGRES_PASSWORD=CHANGE_THIS_TO_STRONG_PASSWORD_123!
POSTGRES_DB=jewellery_erp
DATABASE_URL=postgresql://suvarna_admin:CHANGE_THIS_TO_STRONG_PASSWORD_123!@postgres:5432/jewellery_erp?schema=public

# Application Environment
NODE_ENV=production
PORT=3000

# Security - Session Secret
# MUST BE AT LEAST 32 CHARACTERS IN PRODUCTION
# Generate with: openssl rand -base64 32
SESSION_SECRET=c8f7a93b5e1d4c2a0f8b6e4d2a1c9e7f8a5b3c1d9e7f5a3b1c9e7f5a3b1c9e7f

# Web Server Ports
PROD_PORT=8080
```

> [!IMPORTANT]
> The backend automatically validates `SESSION_SECRET` on startup. If `NODE_ENV=production` and `SESSION_SECRET` is shorter than 32 characters or uses the insecure fallback, the application will terminate immediately to prevent security compromises.

---

## 🚀 Deployment Instructions

### 1. Build and Start Containers

Execute the production Compose stack:

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

### 2. Verify Service Health

Check that all three containers (`suvarna_postgres_prod`, `suvarna_backend_prod`, `suvarna_frontend_prod`) are running:

```bash
docker compose -f docker-compose.prod.yml ps
```

Expected services (from `docker-compose.prod.yml`):
- `suvarna_postgres_prod`: Up (healthy)
- `suvarna_backend_prod`: Up (note: `apps/backend/Dockerfile` currently probes `/api/v1/auth/me`, which returns `401` without a session cookie, so check application logs via `docker compose -f docker-compose.prod.yml logs -f backend` to confirm startup)
- `suvarna_frontend_prod`: Up (healthy)

### 3. Verify Database Migrations

Run database migrations against the production database:

```bash
docker compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy
```

---

## 🔒 Security Checklist

- [x] **Non-Root Execution**: Backend runs under the unprivileged `node` user (UID 1000).
- [x] **Secure Reverse Proxy**: Nginx proxies API calls to `backend:3000` internally; the backend port is not directly exposed to the public internet.
- [x] **Session Signing**: HMAC-SHA-256 session tokens with `crypto.timingSafeEqual` verification.
- [x] **CWE-1236 Formula Injection**: Dynamic inputs sanitized in all CSV exports.
- [x] **Security Headers**: Standard Nginx security headers (`X-Frame-Options`, `X-Content-Type-Options`, `X-XSS-Protection`).

---

## 💾 Backup Automation (Disaster Recovery)

### Automated Daily Backups (Linux / cron)

Add the following entry to `crontab -e`:

```cron
# Run backup daily at 2:00 AM
0 2 * * * cd /opt/suvarna_erp && ./scripts/backup.sh >> /var/log/suvarna_backup.log 2>&1
```

### Automated Daily Backups (Windows Task Scheduler)

Create a scheduled task running at 02:00 daily:
- **Program**: `powershell.exe`
- **Arguments**: `-ExecutionPolicy Bypass -File C:\Suvarna_ERP\scripts\backup.ps1`

### Restoring from Backup

To restore data onto a clean database:

```bash
# Windows
.\scripts\restore.ps1 -BackupFile "backups\backup_jewellery_erp_2026-10-22_174329.sql"

# Linux
./scripts/restore.sh backups/backup_jewellery_erp_2026-10-22_174329.sql
```

The restore script prompts for explicit `'RESTORE'` confirmation (unless `-Force` or `-y` is passed) before overwriting data. Create a manual backup with `scripts/backup.ps1` or `scripts/backup.sh` beforehand if needed.
