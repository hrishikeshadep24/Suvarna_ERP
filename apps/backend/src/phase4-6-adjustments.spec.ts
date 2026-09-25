import 'reflect-metadata';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import supertest from 'supertest';
const request: any = typeof supertest === 'function' ? supertest : ((supertest as any).default || supertest);
import * as cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { PrismaService } from './prisma.service';
import { Prisma } from '@prisma/client';

import { AuthController } from './modules/auth/auth.controller';
import { AuthService } from './modules/auth/auth.service';
import { SettingsController } from './modules/settings/settings.controller';
import { SettingsService } from './modules/settings/settings.service';
import { CategoriesController } from './modules/categories/categories.controller';
import { CategoriesService } from './modules/categories/categories.service';
import { CustomersController } from './modules/customers/customers.controller';
import { CustomersService } from './modules/customers/customers.service';
import { UsersController } from './modules/users/users.controller';
import { UsersService } from './modules/users/users.service';
import { LedgerController } from './modules/ledger/ledger.controller';
import { LedgerService } from './modules/ledger/ledger.service';
import { ReturnsController } from './modules/returns/returns.controller';
import { ReturnsService } from './modules/returns/returns.service';
import { RefundsController } from './modules/refunds/refunds.controller';
import { RefundsService } from './modules/refunds/refunds.service';
import { AuthGuard } from './common/guards/auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import {
  LedgerEntryStatus,
  LedgerEntryType,
  UserRole,
} from '@jewellery-erp/shared';

// Configure NestJS constructor injection metadata for Vitest/esbuild
Reflect.defineMetadata('design:paramtypes', [AuthService], AuthController);
Reflect.defineMetadata('design:paramtypes', [PrismaService], AuthService);
Reflect.defineMetadata('design:paramtypes', [SettingsService], SettingsController);
Reflect.defineMetadata('design:paramtypes', [PrismaService], SettingsService);
Reflect.defineMetadata('design:paramtypes', [CategoriesService], CategoriesController);
Reflect.defineMetadata('design:paramtypes', [PrismaService], CategoriesService);
Reflect.defineMetadata('design:paramtypes', [CustomersService], CustomersController);
Reflect.defineMetadata('design:paramtypes', [PrismaService], CustomersService);
Reflect.defineMetadata('design:paramtypes', [UsersService], UsersController);
Reflect.defineMetadata('design:paramtypes', [PrismaService], UsersService);
Reflect.defineMetadata('design:paramtypes', [LedgerService], LedgerController);
Reflect.defineMetadata('design:paramtypes', [PrismaService], LedgerService);
Reflect.defineMetadata('design:paramtypes', [ReturnsService], ReturnsController);
Reflect.defineMetadata('design:paramtypes', [PrismaService, LedgerService], ReturnsService);
Reflect.defineMetadata('design:paramtypes', [RefundsService], RefundsController);
Reflect.defineMetadata('design:paramtypes', [PrismaService, LedgerService], RefundsService);
Reflect.defineMetadata('design:paramtypes', [PrismaService], AuthGuard);
Reflect.defineMetadata('design:paramtypes', [Reflector], RolesGuard);

describe('Phase 4.6 — Financial Adjustments Real PostgreSQL Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let ledgerService: LedgerService;

  let adminCookie: string;
  let staffCookie: string;
  let adminUserId: string;

  // Test Customer fixtures
  let customer1Id: string;
  let customer2Id: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const cookieMiddleware = (cookieParser as any).default || cookieParser;
    app = moduleFixture.createNestApplication();
    app.use(cookieMiddleware());
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    prisma = app.get(PrismaService);
    ledgerService = app.get(LedgerService);

    // Verify PostgreSQL connection
    await prisma.$queryRaw`SELECT 1`;

    // Authenticate Admin
    const adminLoginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@jewellery.com', password: 'admin123' });
    if (adminLoginRes.headers['set-cookie']) {
      adminCookie = adminLoginRes.headers['set-cookie'].find((c: string) => c.startsWith('session_id='));
    }

    // Authenticate Staff
    const staffLoginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'staff@jewellery.com', password: 'staff123' });
    if (staffLoginRes.headers['set-cookie']) {
      staffCookie = staffLoginRes.headers['set-cookie'].find((c: string) => c.startsWith('session_id='));
    }

    const adminUser = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
    adminUserId = adminUser!.id;

    // Fixture 1: Customer 1 with opening balance of 1,000.00 DEBIT
    const cust1 = await prisma.customer.create({
      data: {
        name: 'Phase 4.6 Customer 1 (Adjustments Test)',
        phone: '9876543201',
        openingBalance: new Prisma.Decimal('1000.00'),
        openingBalanceType: 'DEBIT',
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });
    customer1Id = cust1.id;
    await ledgerService.recordOpeningBalance({
      customerId: customer1Id,
      amount: '1000.00',
      type: 'DEBIT',
    });

    // Fixture 2: Customer 2 with opening balance of 500.00 CREDIT
    const cust2 = await prisma.customer.create({
      data: {
        name: 'Phase 4.6 Customer 2 (Isolation Test)',
        phone: '9876543202',
        openingBalance: new Prisma.Decimal('500.00'),
        openingBalanceType: 'CREDIT',
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });
    customer2Id = cust2.id;
    await ledgerService.recordOpeningBalance({
      customerId: customer2Id,
      amount: '500.00',
      type: 'CREDIT',
    });
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('1. ADMIN can create a DEBIT adjustment and balance increases correctly', async () => {
    // Initial balance: 1000.00
    const res = await request(app.getHttpServer())
      .post(`/api/v1/customers/${customer1Id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({
        type: 'DEBIT',
        amount: 350.50,
        reason: 'Making charge undercount correction',
        remarks: 'Invoice 2026-001 making charge discrepancy',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.entryType).toBe(LedgerEntryType.ADJUSTMENT);
    expect(res.body.data.debitAmount).toBe(350.50);
    expect(res.body.data.creditAmount).toBe(0.00);
    expect(res.body.data.runningBalance).toBe(1350.50);
    expect(res.body.data.remarks).toBe(
      'Making charge undercount correction - Invoice 2026-001 making charge discrepancy',
    );

    // Verify metadata audit fields
    expect(res.body.data.metadata).toBeTruthy();
    const meta = JSON.parse(res.body.data.metadata);
    expect(meta.direction).toBe('DEBIT');
    expect(meta.createdById).toBe(adminUserId);
    expect(meta.createdByName).toBeTruthy();

    // Verify Customer.currentBalance in database
    const updatedCustomer = await prisma.customer.findUnique({
      where: { id: customer1Id },
    });
    expect(Number(updatedCustomer!.currentBalance)).toBe(1350.50);
  });

  it('2. ADMIN can create a CREDIT adjustment and balance decreases correctly', async () => {
    // Balance before: 1350.50 -> Credit adjustment of 150.50 -> Expected: 1200.00
    const res = await request(app.getHttpServer())
      .post(`/api/v1/customers/${customer1Id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({
        type: 'CREDIT',
        amount: 150.50,
        reason: 'Goodwill rounding waiver',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.entryType).toBe(LedgerEntryType.ADJUSTMENT);
    expect(res.body.data.debitAmount).toBe(0.00);
    expect(res.body.data.creditAmount).toBe(150.50);
    expect(res.body.data.runningBalance).toBe(1200.00);
    expect(res.body.data.remarks).toBe('Goodwill rounding waiver');

    const meta = JSON.parse(res.body.data.metadata);
    expect(meta.direction).toBe('CREDIT');
    expect(meta.createdById).toBe(adminUserId);

    const updatedCustomer = await prisma.customer.findUnique({
      where: { id: customer1Id },
    });
    expect(Number(updatedCustomer!.currentBalance)).toBe(1200.00);
  });

  it('3. STAFF cannot create adjustments and receives 403 Forbidden', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/v1/customers/${customer1Id}/adjustments`)
      .set('Cookie', staffCookie)
      .send({
        type: 'DEBIT',
        amount: 100.00,
        reason: 'Unauthorized staff adjustment attempt',
      });

    expect(res.status).toBe(403);

    // Balance should remain unchanged at 1200.00
    const customer = await prisma.customer.findUnique({
      where: { id: customer1Id },
    });
    expect(Number(customer!.currentBalance)).toBe(1200.00);
  });

  it('4. STAFF can view adjustment entries in ledger and statement', async () => {
    const ledgerRes = await request(app.getHttpServer())
      .get(`/api/v1/customers/${customer1Id}/ledger`)
      .set('Cookie', staffCookie);

    expect(ledgerRes.status).toBe(200);
    expect(ledgerRes.body.success).toBe(true);
    const adjustments = ledgerRes.body.data.filter(
      (e: any) => e.entryType === LedgerEntryType.ADJUSTMENT,
    );
    expect(adjustments.length).toBe(2);

    const statementRes = await request(app.getHttpServer())
      .get(`/api/v1/customers/${customer1Id}/statement`)
      .set('Cookie', staffCookie);

    expect(statementRes.status).toBe(200);
    expect(statementRes.body.data.breakdownByType['ADJUSTMENT']).toBeDefined();
    expect(statementRes.body.data.breakdownByType['ADJUSTMENT'].count).toBe(2);
    expect(statementRes.body.data.isReconciled).toBe(true);
  });

  it('5. Amount validation rejects zero and negative amounts with 400 Bad Request', async () => {
    // Zero amount
    const zeroRes = await request(app.getHttpServer())
      .post(`/api/v1/customers/${customer1Id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({
        type: 'DEBIT',
        amount: 0,
        reason: 'Invalid zero amount',
      });
    expect(zeroRes.status).toBe(400);

    // Negative amount
    const negRes = await request(app.getHttpServer())
      .post(`/api/v1/customers/${customer1Id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({
        type: 'CREDIT',
        amount: -50,
        reason: 'Invalid negative amount',
      });
    expect(negRes.status).toBe(400);
  });

  it('6. Reason validation rejects missing or empty reason with 400 Bad Request', async () => {
    const emptyRes = await request(app.getHttpServer())
      .post(`/api/v1/customers/${customer1Id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({
        type: 'DEBIT',
        amount: 100,
        reason: '   ',
      });
    expect(emptyRes.status).toBe(400);
  });

  it('7. Customer isolation: Adjusting Customer 1 does NOT affect Customer 2', async () => {
    // Customer 2 initial balance: -500.00 (CREDIT)
    const cust2Before = await prisma.customer.findUnique({
      where: { id: customer2Id },
    });
    expect(Number(cust2Before!.currentBalance)).toBe(-500.00);

    // Make adjustment on Customer 1
    await request(app.getHttpServer())
      .post(`/api/v1/customers/${customer1Id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({
        type: 'DEBIT',
        amount: 50.00,
        reason: 'Customer 1 isolation check',
      });

    // Customer 2 balance should remain exactly -500.00
    const cust2After = await prisma.customer.findUnique({
      where: { id: customer2Id },
    });
    expect(Number(cust2After!.currentBalance)).toBe(-500.00);

    const cust2Entries = await prisma.customerLedgerEntry.findMany({
      where: { customerId: customer2Id, entryType: LedgerEntryType.ADJUSTMENT },
    });
    expect(cust2Entries.length).toBe(0);
  });

  it('8. Compensating adjustment restores original financial position and preserves audit history', async () => {
    // Current customer 1 balance: 1250.00
    // Record accidental DEBIT of 500.00 -> balance becomes 1750.00
    const errRes = await request(app.getHttpServer())
      .post(`/api/v1/customers/${customer1Id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({
        type: 'DEBIT',
        amount: 500.00,
        reason: 'Accidental debit adjustment to be compensated',
      });
    expect(errRes.status).toBe(201);
    expect(errRes.body.data.runningBalance).toBe(1750.00);

    // Record compensating CREDIT of 500.00 -> balance restored to 1250.00
    const compRes = await request(app.getHttpServer())
      .post(`/api/v1/customers/${customer1Id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({
        type: 'CREDIT',
        amount: 500.00,
        reason: 'Compensating credit for previous accidental debit',
      });
    expect(compRes.status).toBe(201);
    expect(compRes.body.data.runningBalance).toBe(1250.00);

    const finalCustomer = await prisma.customer.findUnique({
      where: { id: customer1Id },
    });
    expect(Number(finalCustomer!.currentBalance)).toBe(1250.00);

    // Both entries exist in ledger history (no deletions, no tampering)
    const errEntry = await prisma.customerLedgerEntry.findUnique({
      where: { id: errRes.body.data.id },
    });
    const compEntry = await prisma.customerLedgerEntry.findUnique({
      where: { id: compRes.body.data.id },
    });
    expect(errEntry).not.toBeNull();
    expect(compEntry).not.toBeNull();
    expect(errEntry!.status).toBe(LedgerEntryStatus.ACTIVE);
    expect(compEntry!.status).toBe(LedgerEntryStatus.ACTIVE);
  });

  it('9. Aliased route /customers/:id/adjustments works identically to /api/v1/customers/:id/adjustments', async () => {
    const res = await request(app.getHttpServer())
      .post(`/customers/${customer1Id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({
        type: 'DEBIT',
        amount: 10.00,
        reason: 'Testing aliased route without api/v1 prefix',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.entryType).toBe(LedgerEntryType.ADJUSTMENT);
  });
});
