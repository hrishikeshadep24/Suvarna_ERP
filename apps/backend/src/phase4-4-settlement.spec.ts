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
  ReturnReason,
  ReturnStatus,
  ReturnSettlementStatus,
  RefundPaymentMethod,
  ReturnItemCondition,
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

describe('Phase 4.4 — Refund + Customer Credit Settlement Real PostgreSQL Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let ledgerService: LedgerService;
  let returnsService: ReturnsService;
  let refundsService: RefundsService;

  let adminCookie: string;
  let staffCookie: string;
  let adminUserId: string;
  let testCategoryId: string;

  // Test Customer & Invoice fixtures
  let customerAId: string;
  let invoiceAId: string;
  let itemA1Id: string;
  let returnAId: string;

  let customerBId: string;
  let invoiceBId: string;
  let itemB1Id: string;
  let returnBId: string;

  let customerCId: string;
  let invoiceCId: string;
  let itemC1Id: string;
  let returnCId: string;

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
    returnsService = app.get(ReturnsService);
    refundsService = app.get(RefundsService);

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

    // Ensure category exists
    let category = await prisma.category.findFirst({ where: { name: 'Gold Jewellery' } });
    if (!category) {
      category = await prisma.category.create({
        data: { name: 'Gold Jewellery', metalType: 'GOLD', defaultPurity: '916' },
      });
    }
    testCategoryId = category.id;

    // Fixture 1: Customer A for Refund Flow
    const custA = await prisma.customer.create({
      data: {
        name: 'Phase 4.4 Customer A (Refund Flow)',
        phone: `988100${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });
    customerAId = custA.id;

    const invA = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: `INV-REFUND-A-${Date.now()}`,
        customerId: customerAId,
        customerName: custA.name,
        goldRate22k: new Prisma.Decimal('7200.00'),
        goldRate24k: new Prisma.Decimal('7800.00'),
        grossItemsAmount: new Prisma.Decimal('10000.00'),
        taxableAmount: new Prisma.Decimal('10000.00'),
        totalTaxAmount: new Prisma.Decimal('0.00'),
        netAmount: new Prisma.Decimal('10000.00'),
        balanceAmount: new Prisma.Decimal('10000.00'),
        status: 'ACTIVE',
        version: 1,
        isCurrent: true,
        createdById: adminUserId,
      },
    });
    invoiceAId = invA.id;

    const itemA1 = await prisma.salesInvoiceItem.create({
      data: {
        invoiceId: invoiceAId,
        categoryId: testCategoryId,
        description: 'Gold Chain 22K',
        grossWeight: new Prisma.Decimal('10.000'),
        netWeight: new Prisma.Decimal('10.000'),
        purity: '916',
        metalRatePerGram: new Prisma.Decimal('7200.00'),
        metalValue: new Prisma.Decimal('8000.00'),
        totalMakingCharge: new Prisma.Decimal('2000.00'),
        totalItemAmount: new Prisma.Decimal('10000.00'),
        gstRate: new Prisma.Decimal('0.00'),
      },
    });
    itemA1Id = itemA1.id;

    // Post SALE ledger entry for Customer A
    await ledgerService.recordSale({
      customerId: customerAId,
      invoiceId: invoiceAId,
      invoiceNumber: invA.invoiceNumber,
      netAmount: 10000.0,
    });

    // Create Return on Invoice A (Amount: ₹4,000)
    const returnARes = await returnsService.createReturn(
      {
        invoiceId: invoiceAId,
        customerId: customerAId,
        reason: ReturnReason.DEFECTIVE,
        remarks: 'Original return remarks for Customer A',
        items: [
          {
            invoiceItemId: itemA1Id,
            returnAmount: 4000,
            returnWeight: 4.0,
            condition: ReturnItemCondition.DAMAGED,
            reason: 'Clasp broken',
          },
        ],
      },
      adminUserId,
    );
    returnAId = returnARes.id;

    // Fixture 2: Customer B for Customer Credit Flow
    const custB = await prisma.customer.create({
      data: {
        name: 'Phase 4.4 Customer B (Credit Flow)',
        phone: `988200${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });
    customerBId = custB.id;

    const invB = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: `INV-CREDIT-B-${Date.now()}`,
        customerId: customerBId,
        customerName: custB.name,
        goldRate22k: new Prisma.Decimal('7200.00'),
        goldRate24k: new Prisma.Decimal('7800.00'),
        grossItemsAmount: new Prisma.Decimal('15000.00'),
        taxableAmount: new Prisma.Decimal('15000.00'),
        totalTaxAmount: new Prisma.Decimal('0.00'),
        netAmount: new Prisma.Decimal('15000.00'),
        balanceAmount: new Prisma.Decimal('0.00'),
        status: 'ACTIVE',
        version: 1,
        isCurrent: true,
        createdById: adminUserId,
      },
    });
    invoiceBId = invB.id;

    const itemB1 = await prisma.salesInvoiceItem.create({
      data: {
        invoiceId: invoiceBId,
        categoryId: testCategoryId,
        description: 'Gold Bangle 22K',
        grossWeight: new Prisma.Decimal('15.000'),
        netWeight: new Prisma.Decimal('15.000'),
        purity: '916',
        metalRatePerGram: new Prisma.Decimal('7200.00'),
        metalValue: new Prisma.Decimal('12000.00'),
        totalMakingCharge: new Prisma.Decimal('3000.00'),
        totalItemAmount: new Prisma.Decimal('15000.00'),
        gstRate: new Prisma.Decimal('0.00'),
      },
    });
    itemB1Id = itemB1.id;

    // Post SALE ledger entry for Customer B (+15,000 DEBIT)
    await ledgerService.recordSale({
      customerId: customerBId,
      invoiceId: invoiceBId,
      invoiceNumber: invB.invoiceNumber,
      netAmount: 15000.0,
    });

    // Record Payment Receipt for full amount (-15,000 CREDIT -> Balance = 0)
    const paymentReceiptB = await prisma.paymentReceipt.create({
      data: {
        receiptNumber: `RCPT-B-${Date.now()}`,
        invoiceId: invoiceBId,
        customerId: customerBId,
        amount: new Prisma.Decimal('15000.00'),
        paymentMode: 'CASH',
      },
    });

    await ledgerService.recordPayment({
      customerId: customerBId,
      paymentReceiptId: paymentReceiptB.id,
      receiptNumber: paymentReceiptB.receiptNumber,
      amount: 15000.0,
      invoiceId: invoiceBId,
    });

    // Create Return for Customer B (₹5,000 CREDIT -> Balance = -5,000 CREDIT)
    const returnBRes = await returnsService.createReturn(
      {
        invoiceId: invoiceBId,
        customerId: customerBId,
        reason: ReturnReason.SIZE_FIT,
        remarks: 'Original return remarks for Customer B',
        items: [
          {
            invoiceItemId: itemB1Id,
            returnAmount: 5000,
            returnWeight: 5.0,
            condition: ReturnItemCondition.INTACT,
            reason: 'Too small',
          },
        ],
      },
      adminUserId,
    );
    returnBId = returnBRes.id;

    // Fixture 3: Customer C for Mutual Exclusivity and Concurrency
    const custC = await prisma.customer.create({
      data: {
        name: 'Phase 4.4 Customer C (Mutual Exclusivity)',
        phone: `988300${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });
    customerCId = custC.id;

    const invC = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: `INV-MUTUAL-C-${Date.now()}`,
        customerId: customerCId,
        customerName: custC.name,
        goldRate22k: new Prisma.Decimal('7200.00'),
        goldRate24k: new Prisma.Decimal('7800.00'),
        grossItemsAmount: new Prisma.Decimal('8000.00'),
        taxableAmount: new Prisma.Decimal('8000.00'),
        totalTaxAmount: new Prisma.Decimal('0.00'),
        netAmount: new Prisma.Decimal('8000.00'),
        balanceAmount: new Prisma.Decimal('8000.00'),
        status: 'ACTIVE',
        version: 1,
        isCurrent: true,
        createdById: adminUserId,
      },
    });
    invoiceCId = invC.id;

    const itemC1 = await prisma.salesInvoiceItem.create({
      data: {
        invoiceId: invoiceCId,
        categoryId: testCategoryId,
        description: 'Gold Ring 22K',
        grossWeight: new Prisma.Decimal('8.000'),
        netWeight: new Prisma.Decimal('8.000'),
        purity: '916',
        metalRatePerGram: new Prisma.Decimal('7200.00'),
        metalValue: new Prisma.Decimal('7000.00'),
        totalMakingCharge: new Prisma.Decimal('1000.00'),
        totalItemAmount: new Prisma.Decimal('8000.00'),
        gstRate: new Prisma.Decimal('0.00'),
      },
    });
    itemC1Id = itemC1.id;

    await ledgerService.recordSale({
      customerId: customerCId,
      invoiceId: invoiceCId,
      invoiceNumber: invC.invoiceNumber,
      netAmount: 8000.0,
    });

    const returnCRes = await returnsService.createReturn(
      {
        invoiceId: invoiceCId,
        customerId: customerCId,
        reason: ReturnReason.DEFECTIVE,
        remarks: 'Original return remarks for Customer C',
        items: [
          {
            invoiceItemId: itemC1Id,
            returnAmount: 3000,
            condition: ReturnItemCondition.DAMAGED,
          },
        ],
      },
      adminUserId,
    );
    returnCId = returnCRes.id;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('1. Full Monetary Refund Flow (Scenario A)', () => {
    it('should successfully process a monetary refund (UPI) as ADMIN', async () => {
      // Prior balance for Customer A: +10,000 (SALE) - 4,000 (RETURN) = +6,000 (DEBIT)
      const custBefore = await prisma.customer.findUnique({ where: { id: customerAId } });
      expect(Number(custBefore!.currentBalance)).toBe(6000.0);

      const res = await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnAId}/refund`)
        .set('Cookie', adminCookie)
        .send({
          paymentMethod: RefundPaymentMethod.UPI,
          referenceNo: 'UPI-REFUND-99999',
          remarks: 'Refund paid via UPI to customer account',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.refundNumber).toMatch(/^REF-\d{4}-\d{4}$/);
      expect(res.body.data.amount).toBe(4000);
      expect(res.body.data.paymentMethod).toBe(RefundPaymentMethod.UPI);
      expect(res.body.data.referenceNo).toBe('UPI-REFUND-99999');
      expect(res.body.data.remarks).toBe('Refund paid via UPI to customer account');

      // Verify Return settlement state in database
      const retInDb = await prisma.return.findUnique({
        where: { id: returnAId },
        include: { refund: true },
      });
      expect(retInDb!.settlementStatus).toBe(ReturnSettlementStatus.REFUNDED);
      expect(retInDb!.settledAt).not.toBeNull();
      expect(retInDb!.settledById).toBe(adminUserId);
      // CRITICAL CHECK: Return.remarks must NOT be mutated!
      expect(retInDb!.remarks).toBe('Original return remarks for Customer A');
      expect(retInDb!.refund).not.toBeNull();
      expect(retInDb!.refund!.refundNumber).toBe(res.body.data.refundNumber);

      // Verify Ledger Entry of type REFUND (DEBIT)
      const ledgerEntries = await prisma.customerLedgerEntry.findMany({
        where: { customerId: customerAId, entryType: LedgerEntryType.REFUND },
      });
      expect(ledgerEntries).toHaveLength(1);
      const refundEntry = ledgerEntries[0];
      expect(Number(refundEntry.debitAmount)).toBe(4000);
      expect(Number(refundEntry.creditAmount)).toBe(0);
      expect(refundEntry.referenceReturnId).toBe(returnAId);
      expect(refundEntry.referenceRefundId).toBe(retInDb!.refund!.id);
      expect(refundEntry.status).toBe(LedgerEntryStatus.ACTIVE);

      // Verify customer balance:
      // Initial: +10,000 DEBIT
      // Return:   -4,000 CREDIT -> 6,000
      // Refund:   +4,000 DEBIT  -> 10,000 DEBIT (money returned to customer, customer owes the remaining goods)
      const custAfter = await prisma.customer.findUnique({ where: { id: customerAId } });
      expect(Number(custAfter!.currentBalance)).toBe(10000.0);
    });

    it('should reject a second refund attempt on the already refunded return', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnAId}/refund`)
        .set('Cookie', adminCookie)
        .send({
          paymentMethod: RefundPaymentMethod.CASH,
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('already been refunded');
    });

    it('should reject settling the refunded return as customer credit (mutual exclusivity)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnAId}/credit`)
        .set('Cookie', adminCookie)
        .send({
          remarks: 'Try to switch to credit',
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('mutually exclusive');
    });
  });

  describe('2. Customer Credit Settlement Flow (Scenario B)', () => {
    it('should successfully settle a return as CUSTOMER CREDIT without creating a second ledger entry', async () => {
      // Prior balance for Customer B: +15,000 (SALE) - 15,000 (PAYMENT) - 5,000 (RETURN) = -5,000 (CREDIT / shop owes customer)
      const custBefore = await prisma.customer.findUnique({ where: { id: customerBId } });
      expect(Number(custBefore!.currentBalance)).toBe(-5000.0);

      // Count ledger entries before credit settlement
      const entriesBefore = await prisma.customerLedgerEntry.count({
        where: { customerId: customerBId },
      });
      expect(entriesBefore).toBe(3); // SALE, PAYMENT, RETURN

      const res = await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnBId}/credit`)
        .set('Cookie', adminCookie)
        .send({
          remarks: 'Customer chose store credit for future gold pendant purchase',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.returnId).toBe(returnBId);
      expect(res.body.data.settlementStatus).toBe(ReturnSettlementStatus.CREDITED);
      expect(res.body.data.settlementRemarks).toBe('Customer chose store credit for future gold pendant purchase');
      expect(res.body.data.refund).toBeNull();

      // Verify Return database record
      const retInDb = await prisma.return.findUnique({ where: { id: returnBId } });
      expect(retInDb!.settlementStatus).toBe(ReturnSettlementStatus.CREDITED);
      expect(retInDb!.settledAt).not.toBeNull();
      expect(retInDb!.settledById).toBe(adminUserId);
      expect(retInDb!.settlementRemarks).toBe('Customer chose store credit for future gold pendant purchase');
      // CRITICAL: Return.remarks must NOT be modified
      expect(retInDb!.remarks).toBe('Original return remarks for Customer B');

      // CRITICAL FINANCIAL RULE: Exactly 0 new ledger entries created!
      const entriesAfter = await prisma.customerLedgerEntry.count({
        where: { customerId: customerBId },
      });
      expect(entriesAfter).toBe(3); // Absolutely no extra entry

      // Customer current balance must remain exactly -5,000 (shop owes customer)
      const custAfter = await prisma.customer.findUnique({ where: { id: customerBId } });
      expect(Number(custAfter!.currentBalance)).toBe(-5000.0);
    });

    it('should reject a second credit settlement attempt on the already credited return', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnBId}/credit`)
        .set('Cookie', adminCookie)
        .send({
          remarks: 'Try to credit again',
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('already settled as CUSTOMER CREDIT');
    });

    it('should reject refunding an already credited return (mutual exclusivity)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnBId}/refund`)
        .set('Cookie', adminCookie)
        .send({
          paymentMethod: RefundPaymentMethod.CASH,
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('mutually exclusive');
    });
  });

  describe('3. Validation Rules (Scenario C & D)', () => {
    it('should reject refund when amount does not match full return amount', async () => {
      // returnC is for ₹3,000
      const res = await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnCId}/refund`)
        .set('Cookie', adminCookie)
        .send({
          paymentMethod: RefundPaymentMethod.CASH,
          amount: 1500, // Partial amount
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('must exactly equal the full return amount');
    });

    it('should reject refund with invalid payment method', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnCId}/refund`)
        .set('Cookie', adminCookie)
        .send({
          paymentMethod: 'CRYPTO',
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Invalid payment method');
    });

    it('should reject settlement on non-existent return', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      const res = await request(app.getHttpServer())
        .post(`/api/v1/returns/${fakeId}/refund`)
        .set('Cookie', adminCookie)
        .send({
          paymentMethod: RefundPaymentMethod.CASH,
        });

      expect(res.status).toBe(404);
    });
  });

  describe('4. RBAC Authorization (Scenario E)', () => {
    it('should reject STAFF from processing a refund (403 Forbidden)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnCId}/refund`)
        .set('Cookie', staffCookie)
        .send({
          paymentMethod: RefundPaymentMethod.CASH,
        });

      expect(res.status).toBe(403);
    });

    it('should reject STAFF from settling customer credit (403 Forbidden)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnCId}/credit`)
        .set('Cookie', staffCookie)
        .send({
          remarks: 'Staff attempt',
        });

      expect(res.status).toBe(403);
    });

    it('should allow STAFF to inspect settlement status (200 OK)', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/returns/${returnAId}/settlement`)
        .set('Cookie', staffCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.settlementStatus).toBe(ReturnSettlementStatus.REFUNDED);
      expect(res.body.data.refund).not.toBeNull();
    });

    it('should allow STAFF to query refunds list (200 OK)', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/refunds')
        .set('Cookie', staffCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items.length).toBeGreaterThanOrEqual(1);
    });

    it('should reject unauthenticated requests with 401 Unauthorized', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnCId}/refund`)
        .send({ paymentMethod: RefundPaymentMethod.CASH });

      expect(res.status).toBe(401);
    });
  });

  describe('5. Concurrency Control (Scenario F)', () => {
    it('should serialize concurrent settlement attempts so only one succeeds', async () => {
      // returnC is UNSETTLED (amount: ₹3,000)
      const attempt1 = request(app.getHttpServer())
        .post(`/api/v1/returns/${returnCId}/refund`)
        .set('Cookie', adminCookie)
        .send({ paymentMethod: RefundPaymentMethod.CASH });

      const attempt2 = request(app.getHttpServer())
        .post(`/api/v1/returns/${returnCId}/credit`)
        .set('Cookie', adminCookie)
        .send({ remarks: 'Concurrent credit attempt' });

      const [res1, res2] = await Promise.all([attempt1, attempt2]);

      // Exactly one must succeed (200 or 201) and the other must fail with 400
      const statuses = [res1.status, res2.status].sort();
      expect(statuses[0]).toBeLessThan(400); // 200 or 201
      expect(statuses[1]).toBe(400); // 400 Bad Request

      // Ensure database state is consistent
      const retInDb = await prisma.return.findUnique({
        where: { id: returnCId },
        include: { refund: true },
      });
      expect(['REFUNDED', 'CREDITED']).toContain(retInDb!.settlementStatus);
      if (retInDb!.settlementStatus === 'REFUNDED') {
        expect(retInDb!.refund).not.toBeNull();
      } else {
        expect(retInDb!.refund).toBeNull();
      }
    });
  });

  describe('6. Queries & Search Integration (Scenario G)', () => {
    it('should query single refund by ID and check fields', async () => {
      const refunds = await prisma.refund.findMany({ take: 1 });
      expect(refunds.length).toBeGreaterThanOrEqual(1);
      const sample = refunds[0];

      const res = await request(app.getHttpServer())
        .get(`/api/v1/refunds/${sample.id}`)
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(sample.id);
      expect(res.body.data.refundNumber).toBe(sample.refundNumber);
      expect(res.body.data.amount).toBe(Number(sample.amount));
    });

    it('should filter refunds by customerId and paymentMethod', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/refunds?customerId=${customerAId}&paymentMethod=UPI`)
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].customerId).toBe(customerAId);
      expect(res.body.data.items[0].paymentMethod).toBe(RefundPaymentMethod.UPI);
    });

    it('should find refund by search query', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/refunds?search=UPI-REFUND-99999`)
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.items[0].referenceNo).toBe('UPI-REFUND-99999');
    });

    it('should include return settlement details when querying Return by ID', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/returns/${returnAId}`)
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.settlementStatus).toBe(ReturnSettlementStatus.REFUNDED);
      expect(res.body.data.refund).not.toBeNull();
      expect(res.body.data.refund.paymentMethod).toBe(RefundPaymentMethod.UPI);
      expect(res.body.data.remarks).toBe('Original return remarks for Customer A');
    });
  });
});
