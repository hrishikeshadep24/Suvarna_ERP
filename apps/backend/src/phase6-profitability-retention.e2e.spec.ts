import 'reflect-metadata';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import supertest from 'supertest';
const request: any = typeof supertest === 'function' ? supertest : ((supertest as any).default || supertest);
import * as cookieParser from 'cookie-parser';
import { ExpensesController } from './modules/expenses/expenses.controller';
import { ExpensesService } from './modules/expenses/expenses.service';
import { ProfitabilityController } from './modules/profitability/profitability.controller';
import { ProfitabilityService } from './modules/profitability/profitability.service';
import { RetentionController } from './modules/retention/retention.controller';
import { RetentionService } from './modules/retention/retention.service';
import { PrismaService } from './prisma.service';
import { AuthGuard } from './common/guards/auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { Reflector } from '@nestjs/core';
import { createTestSessionCookie } from './common/security/session.util';
import { ExpenseCategory, FollowUpChannel, FollowUpType, FollowUpStatus } from '@jewellery-erp/shared';

// Configure NestJS constructor injection metadata for Vitest/esbuild environment
Reflect.defineMetadata('design:paramtypes', [ExpensesService], ExpensesController);
Reflect.defineMetadata('design:paramtypes', [PrismaService], ExpensesService);
Reflect.defineMetadata('design:paramtypes', [ProfitabilityService], ProfitabilityController);
Reflect.defineMetadata('design:paramtypes', [PrismaService], ProfitabilityService);
Reflect.defineMetadata('design:paramtypes', [RetentionService], RetentionController);
Reflect.defineMetadata('design:paramtypes', [PrismaService], RetentionService);
Reflect.defineMetadata('design:paramtypes', [PrismaService], AuthGuard);
Reflect.defineMetadata('design:paramtypes', [Reflector], RolesGuard);

describe('Phase 6 — Profitability, Expenses & Customer Retention E2E', () => {
  let app: INestApplication;
  let mockPrismaService: any;

  const mockAdminUser = {
    id: 'user-admin-id',
    name: 'Admin User',
    email: 'admin@suvarna.com',
    role: 'ADMIN',
    isActive: true,
  };

  const adminSessionCookie = createTestSessionCookie(mockAdminUser.id, 'ADMIN');

  beforeAll(async () => {
    mockPrismaService = {
      $transaction: vi.fn(async (cb) => cb(mockPrismaService)),
      user: {
        findUnique: vi.fn().mockImplementation(({ where }) => {
          if (where.id === mockAdminUser.id) return Promise.resolve(mockAdminUser);
          return Promise.resolve(null);
        }),
      },
      customer: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'cust-1',
          name: 'Pooja Sharma',
        }),
      },
      expense: {
        count: vi.fn().mockResolvedValue(0),
        create: vi.fn().mockResolvedValue({
          id: 'exp-1',
          expenseNumber: 'EXP-2026-00001',
          expenseDate: new Date('2026-10-20'),
          category: ExpenseCategory.RENT,
          amount: 45000,
          paymentMode: 'BANK_TRANSFER',
          payeeName: 'Commercial Plaza Trust',
          referenceNumber: 'NEFT-883921',
          description: 'Showroom monthly lease payment',
          createdById: mockAdminUser.id,
          createdAt: new Date('2026-10-20'),
          createdBy: mockAdminUser,
        }),
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'exp-1',
            expenseNumber: 'EXP-2026-00001',
            expenseDate: new Date('2026-10-20'),
            category: ExpenseCategory.RENT,
            amount: 45000,
            paymentMode: 'BANK_TRANSFER',
            payeeName: 'Commercial Plaza Trust',
            referenceNumber: 'NEFT-883921',
            description: 'Showroom monthly lease payment',
            createdById: mockAdminUser.id,
            createdAt: new Date('2026-10-20'),
            createdBy: mockAdminUser,
          },
        ]),
      },
      return: {
        findMany: vi.fn().mockResolvedValue([]),
      },
      salesInvoice: {
        findUnique: vi.fn().mockResolvedValue(null),
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'inv-1',
            invoiceDate: new Date('2026-10-15'),
            grossItemsAmount: 150000,
            netAmount: 154500,
            items: [
              {
                id: 'item-1',
                categoryId: 'cat-gold',
                categoryName: 'Gold Necklace 22k',
                metalType: 'GOLD',
                totalItemAmount: 154500,
                costOfGoodsSold: 125000, // Tracked COGS
              },
            ],
          },
          {
            id: 'inv-2',
            invoiceDate: new Date('2026-10-16'),
            grossItemsAmount: 50000,
            netAmount: 51500,
            items: [
              {
                id: 'item-2',
                categoryId: 'cat-silver',
                categoryName: 'Silver Articles',
                metalType: 'SILVER',
                totalItemAmount: 51500,
                costOfGoodsSold: null, // Untracked legacy sale
              },
            ],
          },
        ]),
      },
      customerFollowUp: {
        count: vi.fn().mockResolvedValue(1),
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({
          id: 'fu-1',
          customerId: 'cust-1',
          contactDate: new Date('2026-10-20'),
          channel: FollowUpChannel.PHONE_CALL,
          followUpType: FollowUpType.LAPSED_REACTIVATION,
          status: FollowUpStatus.INTERESTED,
          remarks: 'Interested in festive gold bangles collection',
          recordedById: mockAdminUser.id,
          resultingInvoiceId: null,
          createdAt: new Date('2026-10-20'),
          customer: { id: 'cust-1', name: 'Pooja Sharma' },
          recordedBy: mockAdminUser,
          resultingInvoice: null,
        }),
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'fu-1',
            customerId: 'cust-1',
            contactDate: new Date('2026-10-20'),
            channel: FollowUpChannel.PHONE_CALL,
            followUpType: FollowUpType.LAPSED_REACTIVATION,
            status: FollowUpStatus.INTERESTED,
            remarks: 'Interested in festive gold bangles collection',
            recordedById: mockAdminUser.id,
            resultingInvoiceId: null,
            createdAt: new Date('2026-10-20'),
            customer: { id: 'cust-1', name: 'Pooja Sharma' },
            recordedBy: mockAdminUser,
            resultingInvoice: null,
          },
        ]),
      },
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [ExpensesController, ProfitabilityController, RetentionController],
      providers: [
        ExpensesService,
        ProfitabilityService,
        RetentionService,
        { provide: PrismaService, useValue: mockPrismaService },
        AuthGuard,
        RolesGuard,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use((cookieParser as any).default ? (cookieParser as any).default() : cookieParser);
    await app.init();
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  describe('Expenses Management API', () => {
    it('POST /api/v1/expenses records an operational expense', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/expenses')
        .set('Cookie', [adminSessionCookie])
        .send({
          category: ExpenseCategory.RENT,
          amount: 45000,
          paymentMode: 'BANK_TRANSFER',
          payeeName: 'Commercial Plaza Trust',
          referenceNumber: 'NEFT-883921',
          description: 'Showroom monthly lease payment',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.amount).toBe(45000);
      expect(res.body.data.category).toBe(ExpenseCategory.RENT);
    });

    it('GET /api/v1/expenses/summary returns expense aggregation', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/expenses/summary')
        .set('Cookie', [adminSessionCookie]);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalExpenses).toBe(45000);
      expect(res.body.data.breakdownByCategory.length).toBe(1);
    });
  });

  describe('Profitability Intelligence API', () => {
    it('GET /api/v1/profitability/summary separates tracked and untracked sales without distortion', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/profitability/summary')
        .set('Cookie', [adminSessionCookie]);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const data = res.body.data;
      expect(data.grossSales).toBe(200000);
      expect(data.trackedSalesRevenue).toBe(154500);
      expect(data.untrackedSalesRevenue).toBe(51500);
      expect(data.costOfGoodsSold).toBe(125000);
      expect(data.grossProfit).toBe(29500); // 154,500 - 125,000
      expect(data.totalOperatingExpenses).toBe(45000);
      expect(data.netOperatingResult).toBe(-15500); // 29,500 - 45,000
      expect(data.costingMethod).toBe('SPECIFIC_IDENTIFICATION');
      expect(data.disclaimer).toContain('Untracked sales are excluded from COGS');
    });

    it('GET /api/v1/profitability/categories returns margin by category', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/profitability/categories')
        .set('Cookie', [adminSessionCookie]);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(2);
      const goldCat = res.body.data.find((c: any) => c.categoryName === 'Gold Necklace 22k');
      expect(goldCat).toBeDefined();
      expect(goldCat.trackedRevenue).toBe(154500);
      expect(goldCat.cogs).toBe(125000);
      expect(goldCat.grossProfit).toBe(29500);
    });

    it('GET /api/v1/profitability/trends returns trend points', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/profitability/trends?groupBy=month')
        .set('Cookie', [adminSessionCookie]);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.trends.length).toBeGreaterThan(0);
    });
  });

  describe('Customer Retention & Reactivation Outreach API', () => {
    it('POST /api/v1/retention/follow-up logs customer outreach', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/retention/follow-up')
        .set('Cookie', [adminSessionCookie])
        .send({
          customerId: 'cust-1',
          channel: FollowUpChannel.PHONE_CALL,
          followUpType: FollowUpType.LAPSED_REACTIVATION,
          status: FollowUpStatus.INTERESTED,
          remarks: 'Interested in festive gold bangles collection',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.customerName).toBe('Pooja Sharma');
      expect(res.body.data.status).toBe(FollowUpStatus.INTERESTED);
    });

    it('GET /api/v1/retention/campaign-performance returns conversion metrics', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/retention/campaign-performance')
        .set('Cookie', [adminSessionCookie]);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalOutreachCount).toBe(1);
      expect(res.body.data.interestedCount).toBe(1);
    });
  });
});
