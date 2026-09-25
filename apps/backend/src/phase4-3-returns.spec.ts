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
import { AuthGuard } from './common/guards/auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import {
  LedgerEntryStatus,
  LedgerEntryType,
  ReturnReason,
  ReturnStatus,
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
Reflect.defineMetadata('design:paramtypes', [PrismaService], AuthGuard);
Reflect.defineMetadata('design:paramtypes', [Reflector], RolesGuard);

describe('Phase 4.3 — Returns Backend Real PostgreSQL Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let ledgerService: LedgerService;
  let returnsService: ReturnsService;

  let adminCookie: string;
  let staffCookie: string;
  let testUserId: string;
  let testCategoryId: string;

  // Test Entities
  let customerAId: string;
  let customerBId: string;
  let invoiceAId: string;
  let itemA1Id: string;
  let itemA2Id: string;

  let invoiceBId: string;
  let itemB1Id: string;
  let itemB2Id: string;

  let invalidatedInvoiceId: string;
  let supersededInvoiceV1Id: string;
  let supersededInvoiceV2Id: string;
  let walkInInvoiceId: string;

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
    testUserId = adminUser!.id;

    // Ensure a category exists
    let category = await prisma.category.findFirst({ where: { name: 'Gold Jewellery' } });
    if (!category) {
      category = await prisma.category.create({
        data: { name: 'Gold Jewellery', metalType: 'GOLD', defaultPurity: '916' },
      });
    }
    testCategoryId = category.id;

    // 1. Create Customer A (Opening Balance: 0)
    const custA = await prisma.customer.create({
      data: {
        name: 'Phase 4.3 Customer A (Full Return Test)',
        phone: `987000${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });
    customerAId = custA.id;

    // Create Invoice A with 2 items (Total: ₹25,000)
    const invA = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: `INV-RET-A-${Date.now()}`,
        customerId: customerAId,
        customerName: custA.name,
        goldRate22k: new Prisma.Decimal('7200.00'),
        goldRate24k: new Prisma.Decimal('7800.00'),
        grossItemsAmount: new Prisma.Decimal('25000.00'),
        taxableAmount: new Prisma.Decimal('25000.00'),
        totalTaxAmount: new Prisma.Decimal('0.00'),
        netAmount: new Prisma.Decimal('25000.00'),
        balanceAmount: new Prisma.Decimal('25000.00'),
        status: 'ACTIVE',
        version: 1,
        isCurrent: true,
        createdById: testUserId,
      },
    });
    invoiceAId = invA.id;

    const itemA1 = await prisma.salesInvoiceItem.create({
      data: {
        invoiceId: invoiceAId,
        categoryId: testCategoryId,
        description: '22K Gold Bangle 10g',
        grossWeight: new Prisma.Decimal('10.000'),
        netWeight: new Prisma.Decimal('10.000'),
        purity: '916',
        metalRatePerGram: new Prisma.Decimal('7200.00'),
        metalValue: new Prisma.Decimal('15000.00'),
        totalItemAmount: new Prisma.Decimal('15000.00'),
        gstRate: new Prisma.Decimal('0.00'),
      },
    });
    itemA1Id = itemA1.id;

    const itemA2 = await prisma.salesInvoiceItem.create({
      data: {
        invoiceId: invoiceAId,
        categoryId: testCategoryId,
        description: '22K Gold Earrings 5g',
        grossWeight: new Prisma.Decimal('5.000'),
        netWeight: new Prisma.Decimal('5.000'),
        purity: '916',
        metalRatePerGram: new Prisma.Decimal('7200.00'),
        metalValue: new Prisma.Decimal('10000.00'),
        totalItemAmount: new Prisma.Decimal('10000.00'),
        gstRate: new Prisma.Decimal('0.00'),
      },
    });
    itemA2Id = itemA2.id;

    // Post SALE ledger entry for Invoice A -> Customer A balance becomes +25,000 (customer owes shop)
    await ledgerService.recordSale({
      customerId: customerAId,
      invoiceId: invoiceAId,
      invoiceNumber: invA.invoiceNumber,
      netAmount: invA.netAmount,
    });

    // 2. Create Customer B (Partial Returns Test)
    const custB = await prisma.customer.create({
      data: {
        name: 'Phase 4.3 Customer B (Partial Return Test)',
        phone: `987111${Date.now().toString().slice(-4)}`,
        currentBalance: new Prisma.Decimal('0.00'),
      },
    });
    customerBId = custB.id;

    const invB = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: `INV-RET-B-${Date.now()}`,
        customerId: customerBId,
        customerName: custB.name,
        goldRate22k: new Prisma.Decimal('7200.00'),
        goldRate24k: new Prisma.Decimal('7800.00'),
        grossItemsAmount: new Prisma.Decimal('30000.00'),
        taxableAmount: new Prisma.Decimal('30000.00'),
        totalTaxAmount: new Prisma.Decimal('0.00'),
        netAmount: new Prisma.Decimal('30000.00'),
        balanceAmount: new Prisma.Decimal('30000.00'),
        status: 'ACTIVE',
        version: 1,
        isCurrent: true,
        createdById: testUserId,
      },
    });
    invoiceBId = invB.id;

    const itemB1 = await prisma.salesInvoiceItem.create({
      data: {
        invoiceId: invoiceBId,
        categoryId: testCategoryId,
        description: '22K Gold Chain 12g',
        grossWeight: new Prisma.Decimal('12.000'),
        netWeight: new Prisma.Decimal('12.000'),
        purity: '916',
        metalRatePerGram: new Prisma.Decimal('7200.00'),
        metalValue: new Prisma.Decimal('18000.00'),
        totalItemAmount: new Prisma.Decimal('18000.00'),
        gstRate: new Prisma.Decimal('0.00'),
      },
    });
    itemB1Id = itemB1.id;

    const itemB2 = await prisma.salesInvoiceItem.create({
      data: {
        invoiceId: invoiceBId,
        categoryId: testCategoryId,
        description: '22K Gold Pendant 8g',
        grossWeight: new Prisma.Decimal('8.000'),
        netWeight: new Prisma.Decimal('8.000'),
        purity: '916',
        metalRatePerGram: new Prisma.Decimal('7200.00'),
        metalValue: new Prisma.Decimal('12000.00'),
        totalItemAmount: new Prisma.Decimal('12000.00'),
        gstRate: new Prisma.Decimal('0.00'),
      },
    });
    itemB2Id = itemB2.id;

    await ledgerService.recordSale({
      customerId: customerBId,
      invoiceId: invoiceBId,
      invoiceNumber: invB.invoiceNumber,
      netAmount: invB.netAmount,
    });

    // 3. Create Invalidated Invoice
    const invInvalid = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: `INV-RET-INV-${Date.now()}`,
        customerId: customerAId,
        customerName: custA.name,
        goldRate22k: new Prisma.Decimal('7200.00'),
        goldRate24k: new Prisma.Decimal('7800.00'),
        grossItemsAmount: new Prisma.Decimal('5000.00'),
        taxableAmount: new Prisma.Decimal('5000.00'),
        totalTaxAmount: new Prisma.Decimal('0.00'),
        netAmount: new Prisma.Decimal('5000.00'),
        status: 'INVALIDATED',
        version: 1,
        isCurrent: true,
        createdById: testUserId,
      },
    });
    invalidatedInvoiceId = invInvalid.id;

    // 4. Create Superseded Invoice (v1 isCurrent=false, v2 isCurrent=true)
    const invV1 = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: `INV-RET-V1-${Date.now()}`,
        customerId: customerAId,
        customerName: custA.name,
        goldRate22k: new Prisma.Decimal('7200.00'),
        goldRate24k: new Prisma.Decimal('7800.00'),
        grossItemsAmount: new Prisma.Decimal('8000.00'),
        taxableAmount: new Prisma.Decimal('8000.00'),
        totalTaxAmount: new Prisma.Decimal('0.00'),
        netAmount: new Prisma.Decimal('8000.00'),
        status: 'ACTIVE',
        version: 1,
        isCurrent: false, // Superseded
        createdById: testUserId,
      },
    });
    supersededInvoiceV1Id = invV1.id;

    const invV2 = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: `INV-RET-V2-${Date.now()}`,
        customerId: customerAId,
        customerName: custA.name,
        parentInvoiceId: invV1.id,
        goldRate22k: new Prisma.Decimal('7200.00'),
        goldRate24k: new Prisma.Decimal('7800.00'),
        grossItemsAmount: new Prisma.Decimal('8000.00'),
        taxableAmount: new Prisma.Decimal('8000.00'),
        totalTaxAmount: new Prisma.Decimal('0.00'),
        netAmount: new Prisma.Decimal('8000.00'),
        status: 'ACTIVE',
        version: 2,
        isCurrent: true,
        createdById: testUserId,
      },
    });
    supersededInvoiceV2Id = invV2.id;

    // 5. Create Walk-in Invoice without Customer
    const invWalkIn = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: `INV-RET-WALKIN-${Date.now()}`,
        customerId: null,
        customerName: 'Walk-in Cash Guest',
        goldRate22k: new Prisma.Decimal('7200.00'),
        goldRate24k: new Prisma.Decimal('7800.00'),
        grossItemsAmount: new Prisma.Decimal('4000.00'),
        taxableAmount: new Prisma.Decimal('4000.00'),
        totalTaxAmount: new Prisma.Decimal('0.00'),
        netAmount: new Prisma.Decimal('4000.00'),
        status: 'ACTIVE',
        version: 1,
        isCurrent: true,
        createdById: testUserId,
      },
    });
    walkInInvoiceId = invWalkIn.id;
  }, 45000);

  afterAll(async () => {
    try {
      // Clean up test data
      if (customerAId) {
        await prisma.returnItem.deleteMany({ where: { return: { customerId: customerAId } } });
        await prisma.customerLedgerEntry.deleteMany({ where: { customerId: customerAId } });
        await prisma.return.deleteMany({ where: { customerId: customerAId } });
        await prisma.salesInvoiceItem.deleteMany({ where: { invoice: { customerId: customerAId } } });
        await prisma.salesInvoice.deleteMany({ where: { customerId: customerAId } });
        await prisma.customer.delete({ where: { id: customerAId } });
      }

      if (customerBId) {
        await prisma.returnItem.deleteMany({ where: { return: { customerId: customerBId } } });
        await prisma.customerLedgerEntry.deleteMany({ where: { customerId: customerBId } });
        await prisma.return.deleteMany({ where: { customerId: customerBId } });
        await prisma.salesInvoiceItem.deleteMany({ where: { invoice: { customerId: customerBId } } });
        await prisma.salesInvoice.deleteMany({ where: { customerId: customerBId } });
        await prisma.customer.delete({ where: { id: customerBId } });
      }

      if (walkInInvoiceId) {
        await prisma.salesInvoice.delete({ where: { id: walkInInvoiceId } });
      }

      if (app) await app.close();
    } catch (e) {
      console.error('Error during cleanup:', e);
    }
  });

  // 1. Full Return
  it('1. performs full return, creates CREDIT ledger entry, updates customer balance, and verifies RET-YYYY-NNNN sequence', async () => {
    // Customer A initial balance is 25000
    const beforeCust = await prisma.customer.findUnique({ where: { id: customerAId } });
    expect(Number(beforeCust!.currentBalance)).toBe(25000.0);

    const returnPayload = {
      invoiceId: invoiceAId,
      customerId: customerAId,
      reason: ReturnReason.DEFECTIVE,
      remarks: 'Both bangle and earrings returned due to casting defects',
      items: [
        { invoiceItemId: itemA1Id, returnAmount: 15000, returnWeight: 10.0 },
        { invoiceItemId: itemA2Id, returnAmount: 10000, returnWeight: 5.0 },
      ],
    };

    const res = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', staffCookie)
      .send(returnPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    const returnData = res.body.data;

    // Verify RET-YYYY-NNNN sequence format
    expect(returnData.returnNumber).toMatch(/^RET-\d{4}-\d{4}$/);
    expect(returnData.returnAmount).toBe(25000);
    expect(returnData.items).toHaveLength(2);

    // Verify Return record in PostgreSQL
    const dbReturn = await prisma.return.findUnique({
      where: { id: returnData.id },
      include: { items: true, ledgerEntries: true },
    });
    expect(dbReturn).toBeDefined();
    expect(Number(dbReturn!.returnAmount)).toBe(25000.0);
    expect(dbReturn!.status).toBe(ReturnStatus.ACTIVE);

    // Verify CREDIT CustomerLedgerEntry in PostgreSQL
    const returnLedger = await prisma.customerLedgerEntry.findFirst({
      where: { customerId: customerAId, referenceReturnId: returnData.id },
    });
    expect(returnLedger).toBeDefined();
    expect(returnLedger!.entryType).toBe(LedgerEntryType.RETURN);
    expect(Number(returnLedger!.creditAmount)).toBe(25000.0);
    expect(Number(returnLedger!.debitAmount)).toBe(0.0);
    expect(returnLedger!.status).toBe(LedgerEntryStatus.ACTIVE);

    // Verify Customer.currentBalance is updated to 0 (25000 - 25000 = 0)
    const afterCust = await prisma.customer.findUnique({ where: { id: customerAId } });
    expect(Number(afterCust!.currentBalance)).toBe(0.0);

    // Verify NO duplicate CUSTOMER_CREDIT entry is created
    const creditEntries = await prisma.customerLedgerEntry.findMany({
      where: { customerId: customerAId, entryType: LedgerEntryType.CUSTOMER_CREDIT },
    });
    expect(creditEntries).toHaveLength(0);
  });

  // 2. Item-Level Partial Return
  it('2. performs successive item-level partial returns up to limit', async () => {
    // Invoice B (Customer B) has 2 items: itemB1 (₹18,000) and itemB2 (₹12,000)
    // Return Item B1 only (partial return)
    const returnPart1 = {
      invoiceId: invoiceBId,
      customerId: customerBId,
      reason: ReturnReason.CHANGED_MIND,
      remarks: 'Customer only returned chain, keeping pendant',
      items: [{ invoiceItemId: itemB1Id, returnAmount: 18000, returnWeight: 12.0 }],
    };

    const res1 = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', staffCookie)
      .send(returnPart1);

    expect(res1.status).toBe(201);
    expect(res1.body.data.returnAmount).toBe(18000);

    // Customer B balance: 30000 - 18000 = 12000
    const custAfterPart1 = await prisma.customer.findUnique({ where: { id: customerBId } });
    expect(Number(custAfterPart1!.currentBalance)).toBe(12000.0);

    // Check GET /api/v1/invoices/:id/returnable
    const returnableRes = await request(app.getHttpServer())
      .get(`/api/v1/invoices/${invoiceBId}/returnable`)
      .set('Cookie', staffCookie);

    expect(returnableRes.status).toBe(200);
    const returnableData = returnableRes.body.data;
    expect(returnableData.totalAlreadyReturned).toBe(18000);
    expect(returnableData.remainingReturnableAmount).toBe(12000);
    expect(returnableData.isEligibleForReturn).toBe(true);

    const b1Item = returnableData.items.find((i: any) => i.invoiceItemId === itemB1Id);
    expect(b1Item.hasBeenReturned).toBe(true);
    expect(b1Item.remainingReturnableAmount).toBe(0);

    const b2Item = returnableData.items.find((i: any) => i.invoiceItemId === itemB2Id);
    expect(b2Item.hasBeenReturned).toBe(false);
    expect(b2Item.remainingReturnableAmount).toBe(12000);

    // Return Item B2 in second return
    const returnPart2 = {
      invoiceId: invoiceBId,
      customerId: customerBId,
      reason: ReturnReason.DISSATISFIED,
      items: [{ invoiceItemId: itemB2Id, returnAmount: 12000, returnWeight: 8.0 }],
    };

    const res2 = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', adminCookie)
      .send(returnPart2);

    expect(res2.status).toBe(201);
    expect(res2.body.data.returnAmount).toBe(12000);

    // Customer B balance: 12000 - 12000 = 0
    const custAfterPart2 = await prisma.customer.findUnique({ where: { id: customerBId } });
    expect(Number(custAfterPart2!.currentBalance)).toBe(0.0);

    // Returnable endpoint now reports remaining 0 and isEligibleForReturn: false
    const returnableRes2 = await request(app.getHttpServer())
      .get(`/api/v1/invoices/${invoiceBId}/returnable`)
      .set('Cookie', staffCookie);
    expect(returnableRes2.body.data.remainingReturnableAmount).toBe(0);
    expect(returnableRes2.body.data.isEligibleForReturn).toBe(false);
  });

  // 3. Duplicate Item Return Rejection
  it('3. rejects attempting to return an item that has already been returned', async () => {
    // itemA1 was already returned in Test 1
    const res = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', staffCookie)
      .send({
        invoiceId: invoiceAId,
        customerId: customerAId,
        reason: ReturnReason.DEFECTIVE,
        items: [{ invoiceItemId: itemA1Id, returnAmount: 5000 }],
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('has already been returned and cannot be returned again');
  });

  // 4. Excess Return Amount Rejection
  it('4. rejects return amount exceeding remaining item eligible value', async () => {
    // Create new customer & invoice for excess test
    const custTemp = await prisma.customer.create({
      data: { name: 'Customer Temp Excess', currentBalance: new Prisma.Decimal('5000.00') },
    });
    const invTemp = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: `INV-EXCESS-${Date.now()}`,
        customerId: custTemp.id,
        customerName: custTemp.name,
        goldRate22k: new Prisma.Decimal('7200.00'),
        goldRate24k: new Prisma.Decimal('7800.00'),
        grossItemsAmount: new Prisma.Decimal('5000.00'),
        taxableAmount: new Prisma.Decimal('5000.00'),
        totalTaxAmount: new Prisma.Decimal('0.00'),
        netAmount: new Prisma.Decimal('5000.00'),
        status: 'ACTIVE',
        version: 1,
        isCurrent: true,
        createdById: testUserId,
      },
    });
    const itemTemp = await prisma.salesInvoiceItem.create({
      data: {
        invoiceId: invTemp.id,
        categoryId: testCategoryId,
        description: 'Ring',
        grossWeight: new Prisma.Decimal('3.000'),
        netWeight: new Prisma.Decimal('3.000'),
        purity: '916',
        metalRatePerGram: new Prisma.Decimal('7200.00'),
        metalValue: new Prisma.Decimal('5000.00'),
        totalItemAmount: new Prisma.Decimal('5000.00'),
        gstRate: new Prisma.Decimal('0.00'),
      },
    });

    const res = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', staffCookie)
      .send({
        invoiceId: invTemp.id,
        customerId: custTemp.id,
        reason: ReturnReason.SIZE_FIT,
        items: [{ invoiceItemId: itemTemp.id, returnAmount: 6000 }], // ₹6000 > ₹5000
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('exceeds remaining returnable item value');

    // Clean up temp
    await prisma.salesInvoiceItem.delete({ where: { id: itemTemp.id } });
    await prisma.salesInvoice.delete({ where: { id: invTemp.id } });
    await prisma.customer.delete({ where: { id: custTemp.id } });
  });

  // 5. Invalidated Invoice Rejection
  it('5. rejects return against an invalidated invoice', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', staffCookie)
      .send({
        invoiceId: invalidatedInvoiceId,
        customerId: customerAId,
        reason: ReturnReason.BILLING_CORRECTION,
        items: [{ invoiceItemId: itemA1Id, returnAmount: 5000 }],
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('Invoice must be ACTIVE');
  });

  // 6. Superseded Invoice Rejection
  it('6. rejects return against a superseded invoice version', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', staffCookie)
      .send({
        invoiceId: supersededInvoiceV1Id, // isCurrent: false
        customerId: customerAId,
        reason: ReturnReason.EXCHANGE_INTENT,
        items: [{ invoiceItemId: itemA1Id, returnAmount: 5000 }],
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('Cannot record return on a superseded invoice version');
  });

  // 7. Walk-in / Null Customer Rejection
  it('7. rejects return against walk-in invoice without customer', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', staffCookie)
      .send({
        invoiceId: walkInInvoiceId,
        customerId: customerAId,
        reason: ReturnReason.OTHER,
        items: [{ invoiceItemId: itemA1Id, returnAmount: 1000 }],
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('Returns require a valid customer account');
  });

  // 8. Customer Mismatch Rejection
  it('8. rejects return when customer ID does not match invoice customer', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Cookie', staffCookie)
      .send({
        invoiceId: supersededInvoiceV2Id,
        customerId: customerBId, // Mismatched (belongs to Customer A)
        reason: ReturnReason.DEFECTIVE,
        items: [{ invoiceItemId: itemA1Id, returnAmount: 1000 }],
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('Return customer ID does not match the invoice customer ID');
  });

  // 9. Unauthorized / Role Security
  it('9. blocks unauthenticated requests with 401', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/returns');

    expect(res.status).toBe(401);
  });

  // 10. List Returns Endpoint with Filtering
  it('10. returns paginated returns filtered by customer and search', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/returns')
      .query({ customerId: customerAId })
      .set('Cookie', staffCookie);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items).toBeInstanceOf(Array);
    expect(res.body.data.total).toBeGreaterThanOrEqual(1);
  });
});
