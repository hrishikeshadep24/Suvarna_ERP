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

describe('Phase 4.7 — Financial Integration & Permission Hardening Real PostgreSQL Suite', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let ledgerService: LedgerService;
  let returnsService: ReturnsService;
  let refundsService: RefundsService;

  let adminCookie: string;
  let staffCookie: string;
  let adminUserId: string;
  let staffUserId: string;
  let testCategoryId: string;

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

    // Verify PostgreSQL connectivity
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
    const staffUser = await prisma.user.findFirst({ where: { role: 'STAFF' } });
    staffUserId = staffUser!.id;

    // Ensure category exists
    let category = await prisma.category.findFirst({ where: { name: 'Gold Jewellery' } });
    if (!category) {
      category = await prisma.category.create({
        data: { name: 'Gold Jewellery', metalType: 'GOLD', defaultPurity: '916' },
      });
    }
    testCategoryId = category.id;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  // Helper to create an active test invoice with a single returnable item
  async function createTestInvoice(
    customerId: string,
    customerName: string,
    netAmount: number,
  ): Promise<{ invoiceId: string; invoiceNumber: string; itemId: string }> {
    const invNumber = `INV-47-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const invoice = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: invNumber,
        customerId,
        customerName,
        goldRate22k: new Prisma.Decimal('7200.00'),
        goldRate24k: new Prisma.Decimal('7800.00'),
        grossItemsAmount: new Prisma.Decimal(netAmount.toFixed(2)),
        taxableAmount: new Prisma.Decimal(netAmount.toFixed(2)),
        totalTaxAmount: new Prisma.Decimal('0.00'),
        netAmount: new Prisma.Decimal(netAmount.toFixed(2)),
        balanceAmount: new Prisma.Decimal(netAmount.toFixed(2)),
        status: 'ACTIVE',
        version: 1,
        isCurrent: true,
        createdById: adminUserId,
      },
    });

    const item = await prisma.salesInvoiceItem.create({
      data: {
        invoiceId: invoice.id,
        categoryId: testCategoryId,
        description: '22K Gold Bangle',
        grossWeight: new Prisma.Decimal('12.500'),
        netWeight: new Prisma.Decimal('12.500'),
        purity: '916',
        metalRatePerGram: new Prisma.Decimal('7200.00'),
        metalValue: new Prisma.Decimal(netAmount.toFixed(2)),
        totalMakingCharge: new Prisma.Decimal('0.00'),
        totalItemAmount: new Prisma.Decimal(netAmount.toFixed(2)),
        gstRate: new Prisma.Decimal('0.00'),
      },
    });

    // Record SALE ledger entry
    await ledgerService.recordSale({
      customerId,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      netAmount,
    });

    return { invoiceId: invoice.id, invoiceNumber: invoice.invoiceNumber, itemId: item.id };
  }

  // ========================================================================================
  // TEST GROUP 1 — FULL REFUND LIFECYCLE (SALE -> PAYMENT -> RETURN -> MONETARY REFUND)
  // ========================================================================================
  it('TEST GROUP 1: Full Refund Lifecycle (Sale -> Payment -> Return -> Monetary Refund = 0.00 balance)', async () => {
    // 1. Create customer
    const cust = await prisma.customer.create({
      data: {
        name: 'G1 Customer (Refund Lifecycle)',
        phone: `910001${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });

    // 2. Create sales invoice for ₹10,000.00
    const { invoiceId, itemId } = await createTestInvoice(cust.id, cust.name, 10000.00);

    // 3. Verify SALE ledger entry
    let customer = await prisma.customer.findUnique({ where: { id: cust.id } });
    expect(Number(customer!.currentBalance)).toBe(10000.00);

    // 4. Record full payment of ₹10,000.00
    const paymentReceipt = await prisma.paymentReceipt.create({
      data: {
        receiptNumber: `RCPT-G1-${Date.now()}`,
        customerId: cust.id,
        invoiceId,
        amount: new Prisma.Decimal('10000.00'),
        paymentMode: 'CASH',
      },
    });
    await ledgerService.recordPayment({
      customerId: cust.id,
      paymentReceiptId: paymentReceipt.id,
      receiptNumber: paymentReceipt.receiptNumber,
      amount: 10000.00,
      invoiceId,
    });

    // 5. Verify customer balance is 0.00
    customer = await prisma.customer.findUnique({ where: { id: cust.id } });
    expect(Number(customer!.currentBalance)).toBe(0.00);

    // 6. Create Return of ₹4,000.00
    const returnRes = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', adminCookie)
      .send({
        invoiceId,
        customerId: cust.id,
        reason: ReturnReason.DEFECTIVE,
        remarks: 'Group 1 partial physical return',
        items: [
          {
            invoiceItemId: itemId,
            returnAmount: 4000.00,
            returnWeight: 5.000,
          },
        ],
      });
    expect(returnRes.status).toBe(201);
    const returnId = returnRes.body.data.id;

    // 7 & 8. Verify exactly one RETURN CREDIT ledger entry created
    const returnLedgerEntries = await prisma.customerLedgerEntry.findMany({
      where: { customerId: cust.id, entryType: LedgerEntryType.RETURN },
    });
    expect(returnLedgerEntries.length).toBe(1);
    expect(Number(returnLedgerEntries[0].creditAmount)).toBe(4000.00);
    expect(Number(returnLedgerEntries[0].debitAmount)).toBe(0.00);

    // 9. Verify customer balance becomes -4000.00 (advance/store credit)
    customer = await prisma.customer.findUnique({ where: { id: cust.id } });
    expect(Number(customer!.currentBalance)).toBe(-4000.00);

    // 10. Process monetary refund as ADMIN
    const refundRes = await request(app.getHttpServer())
      .post(`/api/v1/returns/${returnId}/refund`)
      .set('Cookie', adminCookie)
      .send({
        paymentMethod: RefundPaymentMethod.CASH,
        amount: 4000.00,
        remarks: 'Group 1 cash payout refund',
      });
    expect(refundRes.status).toBe(201);
    const refundId = refundRes.body.data.id;

    // 11 & 12. Verify exactly one REFUND DEBIT ledger entry created
    const refundLedgerEntries = await prisma.customerLedgerEntry.findMany({
      where: { customerId: cust.id, entryType: LedgerEntryType.REFUND },
    });
    expect(refundLedgerEntries.length).toBe(1);
    expect(Number(refundLedgerEntries[0].debitAmount)).toBe(4000.00);
    expect(Number(refundLedgerEntries[0].creditAmount)).toBe(0.00);

    // 13. Verify refund references return/refund IDs correctly
    expect(refundLedgerEntries[0].referenceReturnId).toBe(returnId);
    expect(refundLedgerEntries[0].referenceRefundId).toBe(refundId);

    // 14. Verify return settlement status becomes REFUNDED
    const updatedReturn = await prisma.return.findUnique({ where: { id: returnId } });
    expect(updatedReturn!.settlementStatus).toBe(ReturnSettlementStatus.REFUNDED);

    // 15. Verify final customer balance is exactly 0.00
    customer = await prisma.customer.findUnique({ where: { id: cust.id } });
    expect(Number(customer!.currentBalance)).toBe(0.00);

    // 16. Verify ledger row count: exactly 1 SALE, 1 PAYMENT, 1 RETURN, 1 REFUND
    const allEntries = await prisma.customerLedgerEntry.findMany({
      where: { customerId: cust.id },
    });
    expect(allEntries.length).toBe(4);

    // 17. Verify statement reconciliation
    const statement = await ledgerService.getCustomerStatement(cust.id);
    expect(statement.totalDebits).toBe(14000.00); // 10000 sale + 4000 refund
    expect(statement.totalCredits).toBe(14000.00); // 10000 payment + 4000 return
    expect(statement.netBalance).toBe(0.00);
    expect(statement.isReconciled).toBe(true);
  });

  // ========================================================================================
  // TEST GROUP 2 — CUSTOMER CREDIT LIFECYCLE (SALE -> PAYMENT -> RETURN -> CUSTOMER CREDIT)
  // ========================================================================================
  it('TEST GROUP 2: Customer Credit Lifecycle (Zero Double-Counting Invariant)', async () => {
    // 1. Create separate customer
    const cust = await prisma.customer.create({
      data: {
        name: 'G2 Customer (Credit Lifecycle)',
        phone: `910002${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });

    // 2. Create sale for ₹10,000.00
    const { invoiceId, itemId } = await createTestInvoice(cust.id, cust.name, 10000.00);

    // 3. Record full payment of ₹10,000.00
    const paymentReceipt = await prisma.paymentReceipt.create({
      data: {
        receiptNumber: `RCPT-G2-${Date.now()}`,
        customerId: cust.id,
        invoiceId,
        amount: new Prisma.Decimal('10000.00'),
        paymentMode: 'UPI',
      },
    });
    await ledgerService.recordPayment({
      customerId: cust.id,
      paymentReceiptId: paymentReceipt.id,
      receiptNumber: paymentReceipt.receiptNumber,
      amount: 10000.00,
      invoiceId,
    });

    // 4. Create Return of ₹4,000.00
    const returnRes = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', adminCookie)
      .send({
        invoiceId,
        customerId: cust.id,
        reason: ReturnReason.SIZE_FIT,
        remarks: 'Customer retaining store credit',
        items: [
          {
            invoiceItemId: itemId,
            returnAmount: 4000.00,
          },
        ],
      });
    expect(returnRes.status).toBe(201);
    const returnId = returnRes.body.data.id;

    // 5 & 6. Verify one RETURN CREDIT entry and negative balance (-4000.00)
    let customer = await prisma.customer.findUnique({ where: { id: cust.id } });
    expect(Number(customer!.currentBalance)).toBe(-4000.00);

    // 7. Settle return as CUSTOMER CREDIT as ADMIN
    const creditRes = await request(app.getHttpServer())
      .post(`/api/v1/returns/${returnId}/credit`)
      .set('Cookie', adminCookie)
      .send({
        remarks: 'Retained as store credit for future jewellery purchase',
      });
    expect(creditRes.status).toBe(200);

    // 8, 9, 10. Verify settlementStatus = CREDITED, settledAt, settledById, remarks
    const updatedReturn = await prisma.return.findUnique({ where: { id: returnId } });
    expect(updatedReturn!.settlementStatus).toBe(ReturnSettlementStatus.CREDITED);
    expect(updatedReturn!.settledAt).not.toBeNull();
    expect(updatedReturn!.settledById).toBe(adminUserId);
    expect(updatedReturn!.settlementRemarks).toBe(
      'Retained as store credit for future jewellery purchase',
    );

    // 11 & 12. ZERO SECOND LEDGER ENTRY: Customer balance remains exactly -4000.00
    customer = await prisma.customer.findUnique({ where: { id: cust.id } });
    expect(Number(customer!.currentBalance)).toBe(-4000.00);

    // 13. Verify no Refund row exists
    const refundsCount = await prisma.refund.count({ where: { returnId } });
    expect(refundsCount).toBe(0);

    // 14 & 15. Explicitly assert exact ledger entries: exactly 3 rows (1 SALE, 1 PAYMENT, 1 RETURN)
    const ledgerEntries = await prisma.customerLedgerEntry.findMany({
      where: { customerId: cust.id },
    });
    expect(ledgerEntries.length).toBe(3);
    const entriesByType = ledgerEntries.map((e) => e.entryType);
    expect(entriesByType).toContain(LedgerEntryType.SALE);
    expect(entriesByType).toContain(LedgerEntryType.PAYMENT);
    expect(entriesByType).toContain(LedgerEntryType.RETURN);
    expect(entriesByType).not.toContain(LedgerEntryType.REFUND);
    expect(entriesByType).not.toContain(LedgerEntryType.CUSTOMER_CREDIT); // No second entry generated!
  });

  // ========================================================================================
  // TEST GROUP 3 — CREDIT + ADJUSTMENTS (SALE -> PAYMENT -> RETURN -> CREDIT -> ADJUSTMENTS)
  // ========================================================================================
  it('TEST GROUP 3: Credit + Adjustments (Reconciliation and Running Balance Integrity)', async () => {
    // 1. Establish customer with negative balance from return (-4000.00)
    const cust = await prisma.customer.create({
      data: {
        name: 'G3 Customer (Adjustments Lifecycle)',
        phone: `910003${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });
    const { invoiceId, itemId } = await createTestInvoice(cust.id, cust.name, 10000.00);

    const paymentReceipt = await prisma.paymentReceipt.create({
      data: {
        receiptNumber: `RCPT-G3-${Date.now()}`,
        customerId: cust.id,
        invoiceId,
        amount: new Prisma.Decimal('10000.00'),
        paymentMode: 'CARD',
      },
    });
    await ledgerService.recordPayment({
      customerId: cust.id,
      paymentReceiptId: paymentReceipt.id,
      amount: 10000.00,
    });

    const returnRes = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', adminCookie)
      .send({
        invoiceId,
        customerId: cust.id,
        reason: ReturnReason.CHANGED_MIND,
        items: [{ invoiceItemId: itemId, returnAmount: 4000.00 }],
      });
    const returnId = returnRes.body.data.id;

    // 2. Settle as Customer Credit
    await request(app.getHttpServer())
      .post(`/api/v1/returns/${returnId}/credit`)
      .set('Cookie', adminCookie)
      .send({ remarks: 'Customer store credit' });

    let customer = await prisma.customer.findUnique({ where: { id: cust.id } });
    expect(Number(customer!.currentBalance)).toBe(-4000.00);

    // 3 & 4. Record ADMIN DEBIT adjustment of ₹500.00
    const debitAdjRes = await request(app.getHttpServer())
      .post(`/api/v1/customers/${cust.id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({
        type: 'DEBIT',
        amount: 500.00,
        reason: 'Making charge undercharge correction',
      });
    expect(debitAdjRes.status).toBe(201);
    expect(debitAdjRes.body.data.debitAmount).toBe(500.00);

    // 5. Verify balance changes by +500.00: -4000 + 500 = -3500.00
    customer = await prisma.customer.findUnique({ where: { id: cust.id } });
    expect(Number(customer!.currentBalance)).toBe(-3500.00);

    // 6 & 7. Record ADMIN CREDIT adjustment of ₹200.00
    const creditAdjRes = await request(app.getHttpServer())
      .post(`/api/v1/customers/${cust.id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({
        type: 'CREDIT',
        amount: 200.00,
        reason: 'Loyalty goodwill discount',
      });
    expect(creditAdjRes.status).toBe(201);
    expect(creditAdjRes.body.data.creditAmount).toBe(200.00);

    // 8. Verify balance changes by -200.00: -3500 - 200 = -3700.00
    customer = await prisma.customer.findUnique({ where: { id: cust.id } });
    expect(Number(customer!.currentBalance)).toBe(-3700.00);

    // 9, 10, 11, 12. Fetch authoritative statement and verify totals
    const statement = await ledgerService.getCustomerStatement(cust.id);
    expect(statement.totalDebits).toBe(10500.00); // 10000 sale + 500 debit adj
    expect(statement.totalCredits).toBe(14200.00); // 10000 payment + 4000 return + 200 credit adj
    expect(statement.netBalance).toBe(-3700.00);
    expect(statement.isReconciled).toBe(true);

    // 13 & 14. Call diagnostic recalculate-balance endpoint as ADMIN
    const recalcRes = await request(app.getHttpServer())
      .post(`/api/v1/customers/${cust.id}/recalculate-balance`)
      .set('Cookie', adminCookie);
    expect(recalcRes.status).toBe(201);
    expect(recalcRes.body.data.currentBalance).toBe(-3700.00);
    expect(recalcRes.body.data.isReconciled).toBe(true);

    // 15. Verify exactly 2 adjustments exist in database
    const adjEntries = await prisma.customerLedgerEntry.findMany({
      where: { customerId: cust.id, entryType: LedgerEntryType.ADJUSTMENT },
    });
    expect(adjEntries.length).toBe(2);
  });

  // ========================================================================================
  // TEST GROUP 4 — COMPLETE PERMISSION MATRIX (ADMIN vs STAFF)
  // ========================================================================================
  it('TEST GROUP 4: Complete Permission Matrix (Backend RBAC Enforcement)', async () => {
    const cust = await prisma.customer.create({
      data: {
        name: 'G4 Permission Test Customer',
        phone: `910004${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });
    const { invoiceId, itemId } = await createTestInvoice(cust.id, cust.name, 5000.00);

    // Create a return for settlement permission testing
    const returnRes = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', staffCookie) // STAFF is allowed to create return!
      .send({
        invoiceId,
        customerId: cust.id,
        reason: ReturnReason.DEFECTIVE,
        items: [{ invoiceItemId: itemId, returnAmount: 2000.00 }],
      });
    expect(returnRes.status).toBe(201);
    const returnId = returnRes.body.data.id;

    // 1. STAFF receives 403 on recalculate-balance
    const staffRecalc = await request(app.getHttpServer())
      .post(`/api/v1/customers/${cust.id}/recalculate-balance`)
      .set('Cookie', staffCookie);
    expect(staffRecalc.status).toBe(403);

    // 2. STAFF receives 403 on refund
    const staffRefund = await request(app.getHttpServer())
      .post(`/api/v1/returns/${returnId}/refund`)
      .set('Cookie', staffCookie)
      .send({ paymentMethod: RefundPaymentMethod.CASH, amount: 2000.00 });
    expect(staffRefund.status).toBe(403);

    // 3. STAFF receives 403 on credit settlement
    const staffCredit = await request(app.getHttpServer())
      .post(`/api/v1/returns/${returnId}/credit`)
      .set('Cookie', staffCookie)
      .send({ remarks: 'Unauthorized staff credit attempt' });
    expect(staffCredit.status).toBe(403);

    // 4. STAFF receives 403 on adjustment creation
    const staffAdj = await request(app.getHttpServer())
      .post(`/api/v1/customers/${cust.id}/adjustments`)
      .set('Cookie', staffCookie)
      .send({ type: 'DEBIT', amount: 100.00, reason: 'Unauthorized staff adjustment' });
    expect(staffAdj.status).toBe(403);

    // Verify STAFF is ALLOWED to read and create returns
    const staffStatement = await request(app.getHttpServer())
      .get(`/api/v1/customers/${cust.id}/statement`)
      .set('Cookie', staffCookie);
    expect(staffStatement.status).toBe(200);

    const staffLedger = await request(app.getHttpServer())
      .get(`/api/v1/customers/${cust.id}/ledger`)
      .set('Cookie', staffCookie);
    expect(staffLedger.status).toBe(200);

    const staffReturnable = await request(app.getHttpServer())
      .get(`/api/v1/invoices/${invoiceId}/returnable`)
      .set('Cookie', staffCookie);
    expect(staffReturnable.status).toBe(200);

    const staffReturnDetail = await request(app.getHttpServer())
      .get(`/api/v1/returns/${returnId}`)
      .set('Cookie', staffCookie);
    expect(staffReturnDetail.status).toBe(200);

    const staffSettlement = await request(app.getHttpServer())
      .get(`/api/v1/returns/${returnId}/settlement`)
      .set('Cookie', staffCookie);
    expect(staffSettlement.status).toBe(200);

    // Verify ADMIN is ALLOWED to perform mutations
    const adminAdj = await request(app.getHttpServer())
      .post(`/api/v1/customers/${cust.id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({ type: 'DEBIT', amount: 50.00, reason: 'Admin authorized adjustment' });
    expect(adminAdj.status).toBe(201);
  });

  // ========================================================================================
  // TEST GROUP 5 — CUSTOMER ISOLATION
  // ========================================================================================
  it('TEST GROUP 5: Customer Isolation (Cross-customer bleed is strictly prohibited)', async () => {
    const custA = await prisma.customer.create({
      data: {
        name: 'G5 Customer A',
        phone: `910005${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });
    const custB = await prisma.customer.create({
      data: {
        name: 'G5 Customer B',
        phone: `910006${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });

    const { invoiceId: invAId, itemId: itemAId } = await createTestInvoice(
      custA.id,
      custA.name,
      8000.00,
    );

    // Attempt to return Customer A's invoice items using Customer B's customerId
    const crossRes = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', adminCookie)
      .send({
        invoiceId: invAId,
        customerId: custB.id, // Mismatched customer!
        reason: ReturnReason.DEFECTIVE,
        items: [{ invoiceItemId: itemAId, returnAmount: 2000.00 }],
      });

    expect(crossRes.status).toBe(400);

    // Verify no return or ledger records were created for Customer B
    const custBEntries = await prisma.customerLedgerEntry.findMany({
      where: { customerId: custB.id },
    });
    expect(custBEntries.length).toBe(0);

    // Verify Customer A balance is unchanged at 8000.00, Customer B is 0.00
    const freshA = await prisma.customer.findUnique({ where: { id: custA.id } });
    const freshB = await prisma.customer.findUnique({ where: { id: custB.id } });
    expect(Number(freshA!.currentBalance)).toBe(8000.00);
    expect(Number(freshB!.currentBalance)).toBe(0.00);

    // Legitimate Customer A return and adjustment
    await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', adminCookie)
      .send({
        invoiceId: invAId,
        customerId: custA.id,
        reason: ReturnReason.DEFECTIVE,
        items: [{ invoiceItemId: itemAId, returnAmount: 1000.00 }],
      });

    await request(app.getHttpServer())
      .post(`/api/v1/customers/${custA.id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({ type: 'DEBIT', amount: 100.00, reason: 'Cust A adjustment' });

    // Verify Customer B statement remains completely empty and untainted
    const statementB = await ledgerService.getCustomerStatement(custB.id);
    expect(statementB.entriesCount).toBe(0);
    expect(statementB.netBalance).toBe(0.00);
  });

  // ========================================================================================
  // TEST GROUP 6 — VERSIONING / INVALIDATION PROTECTION
  // ========================================================================================
  it('TEST GROUP 6: Versioning and Invalidation Protection (Superseded & Invalidated Invoices Blocked)', async () => {
    const cust = await prisma.customer.create({
      data: {
        name: 'G6 Customer Versioning',
        phone: `910007${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });

    // 1. Superseded Invoice Version
    const invV1 = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: `INV-V1-${Date.now()}`,
        customerId: cust.id,
        customerName: cust.name,
        goldRate22k: new Prisma.Decimal('7200.00'),
        goldRate24k: new Prisma.Decimal('7800.00'),
        grossItemsAmount: new Prisma.Decimal('5000.00'),
        taxableAmount: new Prisma.Decimal('5000.00'),
        totalTaxAmount: new Prisma.Decimal('0.00'),
        netAmount: new Prisma.Decimal('5000.00'),
        status: 'SUPERSEDED',
        version: 1,
        isCurrent: false, // Superseded!
        createdById: adminUserId,
      },
    });
    const itemV1 = await prisma.salesInvoiceItem.create({
      data: {
        invoiceId: invV1.id,
        categoryId: testCategoryId,
        description: 'Old Version Item',
        grossWeight: new Prisma.Decimal('5.000'),
        netWeight: new Prisma.Decimal('5.000'),
        purity: '916',
        metalRatePerGram: new Prisma.Decimal('7200.00'),
        metalValue: new Prisma.Decimal('5000.00'),
        totalMakingCharge: new Prisma.Decimal('0.00'),
        totalItemAmount: new Prisma.Decimal('5000.00'),
        gstRate: new Prisma.Decimal('0.00'),
      },
    });

    const supersededRes = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', adminCookie)
      .send({
        invoiceId: invV1.id,
        customerId: cust.id,
        reason: ReturnReason.DEFECTIVE,
        items: [{ invoiceItemId: itemV1.id, returnAmount: 2000.00 }],
      });
    expect(supersededRes.status).toBe(400);

    // 2. Invalidated Invoice
    const { invoiceId: activeInvId, itemId: activeItemId } = await createTestInvoice(
      cust.id,
      cust.name,
      6000.00,
    );
    // Invalidate invoice
    await ledgerService.invalidateInvoice(activeInvId);

    const invalidatedRes = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', adminCookie)
      .send({
        invoiceId: activeInvId,
        customerId: cust.id,
        reason: ReturnReason.DEFECTIVE,
        items: [{ invoiceItemId: activeItemId, returnAmount: 3000.00 }],
      });
    expect(invalidatedRes.status).toBe(400);
  });

  // ========================================================================================
  // TEST GROUP 7 — RETURN ITEM TERMINAL PROTECTION & SETTLE-ONCE
  // ========================================================================================
  it('TEST GROUP 7: Terminal State Protection (Single Return per Item & Settle-Once Invariant)', async () => {
    const cust = await prisma.customer.create({
      data: {
        name: 'G7 Customer Terminal Protection',
        phone: `910008${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });
    const { invoiceId, itemId } = await createTestInvoice(cust.id, cust.name, 5000.00);

    // 1. Create return for the item
    const firstReturnRes = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', adminCookie)
      .send({
        invoiceId,
        customerId: cust.id,
        reason: ReturnReason.DEFECTIVE,
        items: [{ invoiceItemId: itemId, returnAmount: 2500.00 }],
      });
    expect(firstReturnRes.status).toBe(201);
    const returnId = firstReturnRes.body.data.id;

    // 2. Attempt to return the same physical piece again
    const secondReturnRes = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', adminCookie)
      .send({
        invoiceId,
        customerId: cust.id,
        reason: ReturnReason.CHANGED_MIND,
        items: [{ invoiceItemId: itemId, returnAmount: 1000.00 }],
      });
    expect(secondReturnRes.status).toBe(400);

    // Verify exactly 1 ReturnItem and 1 RETURN ledger entry exist
    const returnItems = await prisma.returnItem.findMany({ where: { invoiceItemId: itemId } });
    expect(returnItems.length).toBe(1);

    // 3. Settle as monetary refund
    const refundRes = await request(app.getHttpServer())
      .post(`/api/v1/returns/${returnId}/refund`)
      .set('Cookie', adminCookie)
      .send({ paymentMethod: RefundPaymentMethod.CARD, amount: 2500.00 });
    expect(refundRes.status).toBe(201);

    // 4. Attempt to settle the same return again as Customer Credit
    const reCreditRes = await request(app.getHttpServer())
      .post(`/api/v1/returns/${returnId}/credit`)
      .set('Cookie', adminCookie)
      .send({ remarks: 'Attempting invalid double settlement' });
    expect(reCreditRes.status).toBe(400);

    // 5. Attempt to refund the same return again
    const reRefundRes = await request(app.getHttpServer())
      .post(`/api/v1/returns/${returnId}/refund`)
      .set('Cookie', adminCookie)
      .send({ paymentMethod: RefundPaymentMethod.CASH, amount: 2500.00 });
    expect(reRefundRes.status).toBe(400);

    // Verify refund count remains exactly 1
    const refunds = await prisma.refund.findMany({ where: { returnId } });
    expect(refunds.length).toBe(1);
  });

  // ========================================================================================
  // TEST GROUP 8 — FINANCIAL INVARIANTS & DECIMAL RECONCILIATION
  // ========================================================================================
  it('TEST GROUP 8: Financial Invariants and Running Balance Mathematical Identity', async () => {
    const cust = await prisma.customer.create({
      data: {
        name: 'G8 Customer Mathematical Identity',
        phone: `910009${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });

    // 1. Opening balance: ₹2,000.00 DEBIT
    await ledgerService.recordOpeningBalance({
      customerId: cust.id,
      amount: '2000.00',
      type: 'DEBIT',
    });

    // 2. Sale: ₹10,000.00
    const { invoiceId, itemId } = await createTestInvoice(cust.id, cust.name, 10000.00);

    // 3. Payment: ₹5,000.00
    const receipt = await prisma.paymentReceipt.create({
      data: {
        receiptNumber: `RCPT-G8-${Date.now()}`,
        customerId: cust.id,
        amount: new Prisma.Decimal('5000.00'),
      },
    });
    await ledgerService.recordPayment({
      customerId: cust.id,
      paymentReceiptId: receipt.id,
      amount: 5000.00,
    });

    // 4. Return: ₹3,000.00
    const retRes = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', adminCookie)
      .send({
        invoiceId,
        customerId: cust.id,
        reason: ReturnReason.DEFECTIVE,
        items: [{ invoiceItemId: itemId, returnAmount: 3000.00 }],
      });
    const retId = retRes.body.data.id;

    // 5. Refund: ₹3,000.00
    await request(app.getHttpServer())
      .post(`/api/v1/returns/${retId}/refund`)
      .set('Cookie', adminCookie)
      .send({ paymentMethod: RefundPaymentMethod.UPI, amount: 3000.00 });

    // 6. Debit adjustment: ₹450.00
    await request(app.getHttpServer())
      .post(`/api/v1/customers/${cust.id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({ type: 'DEBIT', amount: 450.00, reason: 'Purity adjustment' });

    // 7. Credit adjustment: ₹150.00
    await request(app.getHttpServer())
      .post(`/api/v1/customers/${cust.id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({ type: 'CREDIT', amount: 150.00, reason: 'Rounding rebate' });

    // Verify running balances chronologically using exact Decimal math
    const entries = await prisma.customerLedgerEntry.findMany({
      where: { customerId: cust.id },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    });

    let expectedRunning = new Prisma.Decimal('0.00');
    let totalDebits = new Prisma.Decimal('0.00');
    let totalCredits = new Prisma.Decimal('0.00');

    for (const entry of entries) {
      if (entry.status === LedgerEntryStatus.ACTIVE) {
        const d = new Prisma.Decimal(entry.debitAmount);
        const c = new Prisma.Decimal(entry.creditAmount);
        expectedRunning = expectedRunning.plus(d).minus(c);
        totalDebits = totalDebits.plus(d);
        totalCredits = totalCredits.plus(c);

        expect(new Prisma.Decimal(entry.runningBalance).equals(expectedRunning)).toBe(true);
      }
    }

    // Expected final balance:
    // +2000 (opening) + 10000 (sale) - 5000 (payment) - 3000 (return) + 3000 (refund) + 450 (debit adj) - 150 (credit adj)
    // = 7300.00
    const finalExpected = new Prisma.Decimal('7300.00');
    expect(expectedRunning.equals(finalExpected)).toBe(true);

    const freshCustomer = await prisma.customer.findUnique({ where: { id: cust.id } });
    expect(new Prisma.Decimal(freshCustomer!.currentBalance).equals(finalExpected)).toBe(true);

    const statement = await ledgerService.getCustomerStatement(cust.id);
    expect(statement.isReconciled).toBe(true);
    expect(new Prisma.Decimal(statement.currentBalance).equals(finalExpected)).toBe(true);
  });

  // ========================================================================================
  // TEST GROUP 9 — ROW-COUNTING & DOUBLE-COUNTING INVARIANTS
  // ========================================================================================
  it('TEST GROUP 9: Row-Counting Invariants (Explicit Ledger Row Cardinality Verification)', async () => {
    const cust = await prisma.customer.create({
      data: {
        name: 'G9 Row Count Customer',
        phone: `910010${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });
    const { invoiceId, itemId } = await createTestInvoice(cust.id, cust.name, 4000.00);

    // Initial: exactly 1 SALE row
    let rows = await prisma.customerLedgerEntry.findMany({ where: { customerId: cust.id } });
    expect(rows.length).toBe(1);

    // Return: exactly 1 RETURN row
    const retRes = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', adminCookie)
      .send({
        invoiceId,
        customerId: cust.id,
        reason: ReturnReason.DEFECTIVE,
        items: [{ invoiceItemId: itemId, returnAmount: 2000.00 }],
      });
    const retId = retRes.body.data.id;

    rows = await prisma.customerLedgerEntry.findMany({ where: { customerId: cust.id } });
    expect(rows.length).toBe(2);

    // Customer Credit settlement: ZERO new ledger rows
    await request(app.getHttpServer())
      .post(`/api/v1/returns/${retId}/credit`)
      .set('Cookie', adminCookie)
      .send({ remarks: 'Store credit settlement' });

    rows = await prisma.customerLedgerEntry.findMany({ where: { customerId: cust.id } });
    expect(rows.length).toBe(2); // Still exactly 2! Zero second entry generated.

    // Adjustment: exactly 1 ADJUSTMENT row per request
    await request(app.getHttpServer())
      .post(`/api/v1/customers/${cust.id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({ type: 'DEBIT', amount: 100.00, reason: 'Row count adjustment' });

    rows = await prisma.customerLedgerEntry.findMany({ where: { customerId: cust.id } });
    expect(rows.length).toBe(3);
  });

  // ========================================================================================
  // TEST GROUP 10 — ATOMICITY & NO PARTIAL MUTATION
  // ========================================================================================
  it('TEST GROUP 10: Atomicity and Error Safety (Failed Operations Leave No Partial Records)', async () => {
    const cust = await prisma.customer.create({
      data: {
        name: 'G10 Atomicity Customer',
        phone: `910011${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });
    const { invoiceId } = await createTestInvoice(cust.id, cust.name, 5000.00);

    const initialReturnsCount = await prisma.return.count();
    const initialLedgerCount = await prisma.customerLedgerEntry.count();

    // 1. Submit invalid return with non-existent item ID
    const failedReturnRes = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', adminCookie)
      .send({
        invoiceId,
        customerId: cust.id,
        reason: ReturnReason.DEFECTIVE,
        items: [{ invoiceItemId: '00000000-0000-0000-0000-000000000000', returnAmount: 1000.00 }],
      });
    expect(failedReturnRes.status).toBe(400);

    // Assert zero partial rows created
    expect(await prisma.return.count()).toBe(initialReturnsCount);
    expect(await prisma.customerLedgerEntry.count()).toBe(initialLedgerCount);

    // 2. Submit invalid adjustment with negative amount
    const failedAdjRes = await request(app.getHttpServer())
      .post(`/api/v1/customers/${cust.id}/adjustments`)
      .set('Cookie', adminCookie)
      .send({
        type: 'DEBIT',
        amount: -500.00,
        reason: 'Invalid negative adjustment',
      });
    expect(failedAdjRes.status).toBe(400);

    // Assert customer balance remained strictly 5000.00
    const freshCust = await prisma.customer.findUnique({ where: { id: cust.id } });
    expect(Number(freshCust!.currentBalance)).toBe(5000.00);
  });
});
