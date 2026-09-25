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
import { AuthGuard } from './common/guards/auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { LedgerEntryStatus, LedgerEntryType } from '@jewellery-erp/shared';

// Configure NestJS constructor injection metadata for Vitest/esbuild environment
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
Reflect.defineMetadata('design:paramtypes', [PrismaService], AuthGuard);
Reflect.defineMetadata('design:paramtypes', [Reflector], RolesGuard);

describe('Phase 4.1 — Real PostgreSQL & Database Integration Verification', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let ledgerService: LedgerService;
  let customersService: CustomersService;

  let adminCookie: string;
  let staffCookie: string;
  let testCustAId: string;
  let testCustBId: string;
  let testInvoiceV1Id: string;
  let testInvoiceV2Id: string;
  let testPaymentId: string;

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
    customersService = app.get(CustomersService);

    // Verify PostgreSQL connection
    await prisma.$queryRaw`SELECT 1`;

    // Authenticate Admin to obtain session cookie
    const adminLoginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@jewellery.com', password: 'admin123' });
    if (adminLoginRes.headers['set-cookie']) {
      adminCookie = adminLoginRes.headers['set-cookie'].find((c: string) => c.startsWith('session_id='));
    }

    // Authenticate Staff to obtain session cookie
    const staffLoginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'staff@jewellery.com', password: 'staff123' });
    if (staffLoginRes.headers['set-cookie']) {
      staffCookie = staffLoginRes.headers['set-cookie'].find((c: string) => c.startsWith('session_id='));
    }
  }, 30000);

  afterAll(async () => {
    // Clean up created test records in real PostgreSQL database
    try {
      if (testCustAId) {
        await prisma.customerLedgerEntry.deleteMany({ where: { customerId: testCustAId } });
        await prisma.paymentReceipt.deleteMany({ where: { customerId: testCustAId } });
        await prisma.salesInvoice.deleteMany({ where: { customerId: testCustAId } });
        await prisma.customer.deleteMany({ where: { id: testCustAId } });
      }
      if (testCustBId) {
        await prisma.customerLedgerEntry.deleteMany({ where: { customerId: testCustBId } });
        await prisma.customer.deleteMany({ where: { id: testCustBId } });
      }
    } catch (e) {
      // Ignore cleanup error
    }
    await app.close();
  });

  // 1. Customer creation and opening balance
  it('1. verifies customer creation and opening balance in real PostgreSQL', async () => {
    const customerA = await customersService.create({
      name: 'Phase 4.1 Verification Customer A',
      phone: '9900112233',
      openingBalance: 5000.0,
      openingBalanceType: 'DEBIT',
    });
    testCustAId = customerA.id;

    // Verify database record in PostgreSQL
    const dbCustomer = await prisma.customer.findUnique({ where: { id: testCustAId } });
    expect(dbCustomer).toBeDefined();
    expect(Number(dbCustomer!.currentBalance)).toBe(5000.0);
    expect(Number(dbCustomer!.openingBalance)).toBe(5000.0);
    expect(dbCustomer!.openingBalanceType).toBe('DEBIT');

    // Verify corresponding opening balance ledger entry in PostgreSQL
    const entries = await prisma.customerLedgerEntry.findMany({
      where: { customerId: testCustAId },
    });
    expect(entries).toHaveLength(1);
    expect(entries[0].entryType).toBe(LedgerEntryType.OPENING_BALANCE);
    expect(Number(entries[0].debitAmount)).toBe(5000.0);
    expect(Number(entries[0].creditAmount)).toBe(0.0);
    expect(Number(entries[0].runningBalance)).toBe(5000.0);
    expect(entries[0].status).toBe(LedgerEntryStatus.ACTIVE);
  });

  // 2. Real sale
  it('2. verifies real sale creates SALE ledger entry and updates balance in PostgreSQL', async () => {
    const user = await prisma.user.findFirst();
    const invoiceV1 = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: `INV-VERIFY-${Date.now()}-1`,
        customerId: testCustAId,
        customerName: 'Phase 4.1 Verification Customer A',
        goldRate22k: new Prisma.Decimal('7200.00'),
        goldRate24k: new Prisma.Decimal('7800.00'),
        grossItemsAmount: new Prisma.Decimal('10000.00'),
        taxableAmount: new Prisma.Decimal('10000.00'),
        totalTaxAmount: new Prisma.Decimal('300.00'),
        netAmount: new Prisma.Decimal('10300.00'),
        balanceAmount: new Prisma.Decimal('10300.00'),
        status: 'ACTIVE',
        version: 1,
        isCurrent: true,
        createdById: user!.id,
      },
    });
    testInvoiceV1Id = invoiceV1.id;

    await ledgerService.recordSale({
      customerId: testCustAId,
      invoiceId: invoiceV1.id,
      invoiceNumber: invoiceV1.invoiceNumber,
      netAmount: invoiceV1.netAmount,
    });

    // Verify SALE ledger entry in PostgreSQL
    const saleEntry = await prisma.customerLedgerEntry.findFirst({
      where: { customerId: testCustAId, referenceInvoiceId: testInvoiceV1Id },
    });
    expect(saleEntry).toBeDefined();
    expect(saleEntry!.entryType).toBe(LedgerEntryType.SALE);
    expect(Number(saleEntry!.debitAmount)).toBe(10300.0);
    expect(Number(saleEntry!.creditAmount)).toBe(0.0);

    // Verify updated balance in PostgreSQL: 5000 + 10300 = 15300
    const dbCustomer = await prisma.customer.findUnique({ where: { id: testCustAId } });
    expect(Number(dbCustomer!.currentBalance)).toBe(15300.0);
  });

  // 3. Real payment
  it('3. verifies real payment creates PAYMENT ledger entry and updates balance in PostgreSQL', async () => {
    const payment = await prisma.paymentReceipt.create({
      data: {
        receiptNumber: `RCPT-VERIFY-${Date.now()}`,
        customerId: testCustAId,
        invoiceId: testInvoiceV1Id,
        paymentMode: 'CASH',
        amount: new Prisma.Decimal('5300.00'),
      },
    });
    testPaymentId = payment.id;

    await ledgerService.recordPayment({
      customerId: testCustAId,
      paymentReceiptId: payment.id,
      amount: payment.amount,
      receiptNumber: payment.receiptNumber,
    });

    // Verify PAYMENT ledger entry in PostgreSQL
    const paymentEntry = await prisma.customerLedgerEntry.findFirst({
      where: { customerId: testCustAId, referencePaymentId: testPaymentId },
    });
    expect(paymentEntry).toBeDefined();
    expect(paymentEntry!.entryType).toBe(LedgerEntryType.PAYMENT);
    expect(Number(paymentEntry!.debitAmount)).toBe(0.0);
    expect(Number(paymentEntry!.creditAmount)).toBe(5300.0);

    // Verify updated balance in PostgreSQL: 15300 - 5300 = 10000
    const dbCustomer = await prisma.customer.findUnique({ where: { id: testCustAId } });
    expect(Number(dbCustomer!.currentBalance)).toBe(10000.0);
  });

  // 4. Bill versioning
  it('4. verifies bill versioning supersedes old version and excludes it from balance (no double counting)', async () => {
    const user = await prisma.user.findFirst();
    const invoiceV2 = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: `INV-VERIFY-${Date.now()}-2`,
        customerId: testCustAId,
        customerName: 'Phase 4.1 Verification Customer A',
        goldRate22k: new Prisma.Decimal('7200.00'),
        goldRate24k: new Prisma.Decimal('7800.00'),
        grossItemsAmount: new Prisma.Decimal('12000.00'),
        taxableAmount: new Prisma.Decimal('12000.00'),
        totalTaxAmount: new Prisma.Decimal('360.00'),
        netAmount: new Prisma.Decimal('12360.00'),
        balanceAmount: new Prisma.Decimal('12360.00'),
        status: 'ACTIVE',
        version: 2,
        isCurrent: true,
        parentInvoiceId: testInvoiceV1Id,
        createdById: user!.id,
      },
    });
    testInvoiceV2Id = invoiceV2.id;

    await ledgerService.recordSale({
      customerId: testCustAId,
      invoiceId: invoiceV2.id,
      invoiceNumber: invoiceV2.invoiceNumber,
      parentInvoiceId: testInvoiceV1Id,
      netAmount: invoiceV2.netAmount,
    });

    // Old version v1 must be SUPERSEDED
    const v1Entry = await prisma.customerLedgerEntry.findFirst({
      where: { referenceInvoiceId: testInvoiceV1Id },
    });
    expect(v1Entry!.status).toBe(LedgerEntryStatus.SUPERSEDED);

    // New version v2 must be ACTIVE
    const v2Entry = await prisma.customerLedgerEntry.findFirst({
      where: { referenceInvoiceId: testInvoiceV2Id },
    });
    expect(v2Entry!.status).toBe(LedgerEntryStatus.ACTIVE);

    // Balance = Opening (5000) + V2 (12360) - Payment (5300) = 12060
    // Strictly no double counting of V1 (10300)
    const dbCustomer = await prisma.customer.findUnique({ where: { id: testCustAId } });
    expect(Number(dbCustomer!.currentBalance)).toBe(12060.0);
  });

  // 5. Invalidation
  it('5. verifies bill invalidation excludes invoice from active balance in PostgreSQL', async () => {
    await ledgerService.invalidateInvoice(testInvoiceV2Id);

    // Invoice status and ledger entry status must be INVALIDATED
    const invoice = await prisma.salesInvoice.findUnique({ where: { id: testInvoiceV2Id } });
    expect(invoice!.status).toBe('INVALIDATED');

    const entry = await prisma.customerLedgerEntry.findFirst({
      where: { referenceInvoiceId: testInvoiceV2Id },
    });
    expect(entry!.status).toBe(LedgerEntryStatus.INVALIDATED);

    // Balance without V2 = Opening (5000) - Payment (5300) = -300
    const dbCustomer = await prisma.customer.findUnique({ where: { id: testCustAId } });
    expect(Number(dbCustomer!.currentBalance)).toBe(-300.0);
  });

  // 6. Restoration
  it('6. verifies bill restoration includes invoice back into active balance in PostgreSQL', async () => {
    await ledgerService.restoreInvoice(testInvoiceV2Id);

    // Invoice status and ledger entry status must be ACTIVE
    const invoice = await prisma.salesInvoice.findUnique({ where: { id: testInvoiceV2Id } });
    expect(invoice!.status).toBe('ACTIVE');

    const entry = await prisma.customerLedgerEntry.findFirst({
      where: { referenceInvoiceId: testInvoiceV2Id },
    });
    expect(entry!.status).toBe(LedgerEntryStatus.ACTIVE);

    // Balance with restored V2 = -300 + 12360 = 12060
    const dbCustomer = await prisma.customer.findUnique({ where: { id: testCustAId } });
    expect(Number(dbCustomer!.currentBalance)).toBe(12060.0);
  });

  // 7. Statement
  it('7. verifies customer statement endpoint returns reconciled breakdown matching PostgreSQL ledger', async () => {
    const res = await request(app.getHttpServer())
      .get(`/customers/${testCustAId}/statement`)
      .set('Cookie', adminCookie || '');

    expect([200, 201]).toContain(res.status);
    expect(res.body.success).toBe(true);

    const statement = res.body.data;
    expect(statement.customerId).toBe(testCustAId);
    expect(statement.openingBalance).toBe(5000.0);
    expect(statement.totalDebits).toBe(17360.0); // 5000 opening + 12360 V2
    expect(statement.totalCredits).toBe(5300.0); // 5300 payment
    expect(statement.netBalance).toBe(12060.0);
    expect(statement.currentBalance).toBe(12060.0);
    expect(statement.isReconciled).toBe(true);
    expect(statement.entries.length).toBeGreaterThanOrEqual(4);
  });

  // 8. Customer isolation
  it('8. verifies customer isolation in PostgreSQL (Customer B transactions do not affect Customer A)', async () => {
    const customerB = await customersService.create({
      name: 'Phase 4.1 Verification Customer B',
      phone: '9900998877',
      openingBalance: 2500.0,
      openingBalanceType: 'CREDIT',
    });
    testCustBId = customerB.id;

    // Customer B should have -2500 balance
    const dbCustomerB = await prisma.customer.findUnique({ where: { id: testCustBId } });
    expect(Number(dbCustomerB!.currentBalance)).toBe(-2500.0);

    // Customer A should remain completely unaffected at 12060.0
    const dbCustomerA = await prisma.customer.findUnique({ where: { id: testCustAId } });
    expect(Number(dbCustomerA!.currentBalance)).toBe(12060.0);
  });

  // 9. Decimal correctness
  it('9. verifies exact Decimal precision in PostgreSQL without floating-point drift', async () => {
    // Record adjustment with precise cents
    await ledgerService.recordAdjustment({
      customerId: testCustAId,
      type: 'DEBIT',
      amount: new Prisma.Decimal('0.10'),
      remarks: 'Precision verification debit',
    });
    await ledgerService.recordAdjustment({
      customerId: testCustAId,
      type: 'CREDIT',
      amount: new Prisma.Decimal('0.30'),
      remarks: 'Precision verification credit',
    });

    // 12060.00 + 0.10 - 0.30 = 12059.80 exactly
    const dbCustomer = await prisma.customer.findUnique({ where: { id: testCustAId } });
    expect(dbCustomer!.currentBalance.toFixed(2)).toBe('12059.80');
    expect(Number(dbCustomer!.currentBalance)).toBe(12059.80);
  });

  // 10. Permissions & RBAC
  it('10. verifies RBAC permissions: unauthenticated rejects, STAFF is forbidden on recalculation, ADMIN succeeds', async () => {
    // Unauthenticated GET statement -> 401
    const unauthGet = await request(app.getHttpServer()).get(`/customers/${testCustAId}/statement`);
    expect(unauthGet.status).toBe(401);

    // Unauthenticated POST recalculate -> 401
    const unauthPost = await request(app.getHttpServer()).post(`/customers/${testCustAId}/recalculate-balance`);
    expect(unauthPost.status).toBe(401);

    // STAFF POST recalculate -> 403 Forbidden
    if (staffCookie) {
      const staffPost = await request(app.getHttpServer())
        .post(`/customers/${testCustAId}/recalculate-balance`)
        .set('Cookie', staffCookie);
      expect(staffPost.status).toBe(403);
    }

    // ADMIN POST recalculate -> 200/201 Success
    if (adminCookie) {
      const adminPost = await request(app.getHttpServer())
        .post(`/customers/${testCustAId}/recalculate-balance`)
        .set('Cookie', adminCookie);
      expect([200, 201]).toContain(adminPost.status);
      expect(adminPost.body.success).toBe(true);
      expect(adminPost.body.data.isReconciled).toBe(true);
    }
  });
});
