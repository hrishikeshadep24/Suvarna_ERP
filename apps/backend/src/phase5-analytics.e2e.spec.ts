import 'reflect-metadata';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import supertest from 'supertest';
const request: any = typeof supertest === 'function' ? supertest : ((supertest as any).default || supertest);
import * as cookieParser from 'cookie-parser';
import { AnalyticsController } from './modules/analytics/analytics.controller';
import { AnalyticsService } from './modules/analytics/analytics.service';
import { PrismaService } from './prisma.service';
import { AuthGuard } from './common/guards/auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { Reflector } from '@nestjs/core';

import { createTestSessionCookie } from './common/security/session.util';

// Configure NestJS constructor injection metadata for Vitest/esbuild environment
Reflect.defineMetadata('design:paramtypes', [AnalyticsService], AnalyticsController);
Reflect.defineMetadata('design:paramtypes', [PrismaService], AnalyticsService);
Reflect.defineMetadata('design:paramtypes', [PrismaService], AuthGuard);
Reflect.defineMetadata('design:paramtypes', [Reflector], RolesGuard);

describe('Phase 5 — Analytics API E2E & RBAC Verification', () => {
  let app: INestApplication;
  let mockPrismaService: any;

  const mockAdminUser = {
    id: 'user-admin-id',
    name: 'Admin User',
    email: 'admin@suvarna.com',
    role: 'ADMIN',
    isActive: true,
  };

  const mockStaffUser = {
    id: 'user-staff-id',
    name: 'Staff User',
    email: 'staff@suvarna.com',
    role: 'STAFF',
    isActive: true,
  };

  const adminSessionCookie = createTestSessionCookie(mockAdminUser.id, 'ADMIN');
  const staffSessionCookie = createTestSessionCookie(mockStaffUser.id, 'STAFF');

  beforeAll(async () => {
    mockPrismaService = {
      user: {
        findUnique: vi.fn().mockImplementation(({ where }) => {
          if (where.id === mockAdminUser.id) return Promise.resolve(mockAdminUser);
          if (where.id === mockStaffUser.id) return Promise.resolve(mockStaffUser);
          return Promise.resolve(null);
        }),
      },
      salesInvoice: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'inv-1',
            grossItemsAmount: '100000.00',
            totalDiscount: '2000.00',
            overallDiscountAmount: '1000.00',
            taxableAmount: '98000.00',
            cgstAmount: '1470.00',
            sgstAmount: '1470.00',
            igstAmount: '0.00',
            totalTaxAmount: '2940.00',
            roundOff: '0.00',
            netAmount: '100940.00',
            oldGoldDeduction: '5000.00',
            status: 'ACTIVE',
            isCurrent: true,
            invoiceDate: new Date('2026-10-21T10:00:00Z'),
            items: [
              {
                id: 'item-1',
                categoryId: 'cat-1',
                categoryName: 'Ring',
                metalType: 'GOLD',
                grossWeight: '5.500',
                netWeight: '5.000',
                stoneWeight: '0.500',
                discountAmount: '1000.00',
                totalItemAmount: '100940.00',
              },
            ],
          },
        ]),
        count: vi.fn().mockResolvedValue(1),
        groupBy: vi.fn().mockResolvedValue([]),
      },
      customer: {
        count: vi.fn().mockResolvedValue(5),
      },
      return: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'ret-1',
            returnAmount: '10000.00',
            status: 'ACTIVE',
            returnDate: new Date('2026-10-21T15:00:00Z'),
            settlementStatus: 'CREDITED',
            items: [
              {
                returnWeight: '1.000',
                returnAmount: '10000.00',
                invoiceItem: {
                  categoryId: 'cat-1',
                  categoryName: 'Ring',
                },
              },
            ],
          },
        ]),
      },
      paymentReceipt: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'rec-1',
            paymentMode: 'UPI',
            amount: '100940.00',
          },
        ]),
      },
      refund: {
        findMany: vi.fn().mockResolvedValue([]),
      },
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [AnalyticsController],
      providers: [
        AnalyticsService,
        { provide: PrismaService, useValue: mockPrismaService },
        AuthGuard,
        RolesGuard,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    const cookieMiddleware: any = cookieParser;
    app.use(typeof cookieMiddleware === 'function' ? cookieMiddleware() : cookieMiddleware.default());
    await app.init();
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  describe('Authentication & Authorization Guards', () => {
    it('should block unauthenticated requests with 401', async () => {
      const res = await request(app.getHttpServer()).get('/api/v1/analytics/summary');
      expect(res.status).toBe(401);
    });

    it('should allow ADMIN role access to all analytics endpoints', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/analytics/summary')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalValidBills).toBe(1);
      expect(res.body.data.invalidBillsCount).toBe(1);
    });

    it('should allow STAFF role access to all analytics endpoints', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/analytics/summary')
        .set('Cookie', staffSessionCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('Input Validation & Date Boundaries', () => {
    it('should reject invalid date range where startDate > endDate with 400', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/analytics/summary?startDate=2026-10-25&endDate=2026-10-20')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(400);
    });

    it('should reject unparseable date parameter with 400', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/analytics/summary?startDate=invalid-date')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/v1/analytics/categories', () => {
    it('should return category breakdown with weight, item count, revenue and returns', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/analytics/categories')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.categories).toHaveLength(1);
      expect(res.body.data.categories[0].categoryName).toBe('Ring');
      expect(res.body.data.categories[0].totalNetWeight).toBe(5);
      expect(res.body.data.categories[0].itemsCount).toBe(1);
      expect(res.body.data.categories[0].returnedAmount).toBe(10000);
    });
  });

  describe('GET /api/v1/analytics/revenue-trends', () => {
    it('should return trend points grouped by day', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/analytics/revenue-trends?groupBy=day')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.groupBy).toBe('day');
      expect(res.body.data.trends).toHaveLength(1);
      expect(res.body.data.trends[0].date).toBe('2026-10-21');
    });

    it('should return trend points grouped by month', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/analytics/revenue-trends?groupBy=month')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.groupBy).toBe('month');
      expect(res.body.data.trends[0].date).toBe('2026-10');
    });
  });

  describe('GET /api/v1/analytics/payment-methods', () => {
    it('should return payment methods breakdown and credit summary', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/analytics/payment-methods')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const upi = res.body.data.methods.find((m: any) => m.method === 'UPI');
      expect(upi).toBeDefined();
      expect(upi.grossAmount).toBe(100940);
      expect(res.body.data.creditSummary.storeCreditSettledFromReturns).toBe(10000);
    });
  });

  describe('Business Intelligence Endpoints (Step 2 - 5)', () => {
    it('GET /api/v1/analytics/monthly-performance - should return monthly performance analytics', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/analytics/monthly-performance')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.months).toBeDefined();
    });

    it('GET /api/v1/analytics/customer-retention - should return retention and lapsed opportunities', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/analytics/customer-retention?inactivityThresholdDays=60')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.repeatPurchaseRate).toBeDefined();
      expect(res.body.data.potentialLapsedOpportunities).toBeDefined();
    });

    it('GET /api/v1/analytics/action-centre - should return actionable insights and disclaimers', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/analytics/action-centre')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.insights).toBeDefined();
      expect(res.body.data.suggestedTargets).toBeDefined();
      expect(res.body.data.disclaimers.profitDisclaimer).toContain('Cost of Goods Sold (COGS)');
      expect(res.body.data.disclaimers.inventoryDisclaimer).toContain('Stock-on-hand');
    });
  });
});
