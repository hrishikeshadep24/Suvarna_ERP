import 'reflect-metadata';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import supertest from 'supertest';
const request: any = typeof supertest === 'function' ? supertest : ((supertest as any).default || supertest);
import * as cookieParser from 'cookie-parser';
import { InventoryController } from './modules/inventory/inventory.controller';
import { InventoryService } from './modules/inventory/inventory.service';
import { PrismaService } from './prisma.service';
import { AuthGuard } from './common/guards/auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { Reflector } from '@nestjs/core';
import { createTestSessionCookie } from './common/security/session.util';

Reflect.defineMetadata('design:paramtypes', [InventoryService], InventoryController);
Reflect.defineMetadata('design:paramtypes', [PrismaService], InventoryService);
Reflect.defineMetadata('design:paramtypes', [PrismaService], AuthGuard);
Reflect.defineMetadata('design:paramtypes', [Reflector], RolesGuard);

describe('Phase 6 — Inventory Intelligence E2E Verification', () => {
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
      user: {
        findUnique: vi.fn().mockImplementation(({ where }) => {
          if (where.id === mockAdminUser.id) return Promise.resolve(mockAdminUser);
          return Promise.resolve(null);
        }),
      },
      supplier: {
        count: vi.fn().mockResolvedValue(0),
        findUnique: vi.fn().mockResolvedValue(null),
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'sup-1',
            supplierCode: 'SUP-2026-0001',
            name: 'Vaidya Bullion',
            openingBalance: 0,
            currentBalance: 0,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ]),
        create: vi.fn().mockImplementation(({ data }) =>
          Promise.resolve({
            id: 'sup-1',
            ...data,
            createdAt: new Date(),
            updatedAt: new Date(),
          }),
        ),
      },
      inventoryItem: {
        count: vi.fn().mockResolvedValue(1),
        findUnique: vi.fn().mockImplementation(({ where }) => {
          if (where.itemCode === 'TAG-2026-0001' || where.id === 'item-1') {
            return Promise.resolve({
              id: 'item-1',
              itemCode: 'TAG-2026-0001',
              trackingType: 'TAGGED',
              categoryName: 'Gold Bangles',
              metalType: 'GOLD',
              purity: '22K',
              description: '22K Traditional Bangle',
              grossWeight: '20.000',
              netWeight: '20.000',
              quantity: 1,
              status: 'IN_STOCK',
              totalPurchaseCost: '120000.00',
              purchaseDate: new Date(),
              createdAt: new Date(),
              updatedAt: new Date(),
            });
          }
          return Promise.resolve(null);
        }),
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'item-1',
            itemCode: 'TAG-2026-0001',
            trackingType: 'TAGGED',
            categoryName: 'Gold Bangles',
            metalType: 'GOLD',
            purity: '22K',
            description: '22K Traditional Bangle',
            grossWeight: '20.000',
            netWeight: '20.000',
            quantity: 1,
            status: 'IN_STOCK',
            totalPurchaseCost: '120000.00',
            purchaseDate: new Date(),
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ]),
        create: vi.fn().mockImplementation(({ data }) =>
          Promise.resolve({
            id: 'item-1',
            ...data,
            purchaseDate: new Date(),
            createdAt: new Date(),
            updatedAt: new Date(),
          }),
        ),
        update: vi.fn().mockImplementation(({ data }) =>
          Promise.resolve({
            id: 'item-1',
            ...data,
          }),
        ),
      },
      stockMovement: {
        count: vi.fn().mockResolvedValue(0),
        create: vi.fn().mockImplementation(({ data }) =>
          Promise.resolve({
            id: 'mov-1',
            ...data,
            movementDate: new Date(),
            createdAt: new Date(),
          }),
        ),
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'mov-1',
            movementNumber: 'STK-2026-00001',
            movementDate: new Date(),
            movementType: 'PURCHASE_INWARD',
            inventoryItemId: 'item-1',
            quantityChange: 1,
            grossWeightChange: '20.000',
            netWeightChange: '20.000',
            unitCost: '120000.00',
            totalCost: '120000.00',
            createdAt: new Date(),
          },
        ]),
      },
      $transaction: vi.fn((cb) => cb(mockPrismaService)),
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [InventoryController],
      providers: [
        InventoryService,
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

  describe('Suppliers Management', () => {
    it('POST /api/v1/inventory/suppliers - should create a supplier', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/inventory/suppliers')
        .set('Cookie', adminSessionCookie)
        .send({
          name: 'Vaidya Bullion',
          contactPerson: 'Kishore',
          phone: '9876543210',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Vaidya Bullion');
    });

    it('GET /api/v1/inventory/suppliers - should return suppliers list', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/inventory/suppliers')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
    });
  });

  describe('Inventory Items & Inward Tagging', () => {
    it('POST /api/v1/inventory/items - should inward a tagged piece with specific identification cost', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/inventory/items')
        .set('Cookie', adminSessionCookie)
        .send({
          categoryName: 'Gold Bangles',
          metalType: 'GOLD',
          purity: '22K',
          description: '22K Traditional Bangle',
          grossWeight: 20.0,
          netWeight: 20.0,
          metalCostPerGram: 5500,
          makingChargeCost: 10000,
          stoneCost: 0,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      // Cost = 20g * 5500 + 10000 = 120000
      expect(res.body.data.totalPurchaseCost).toBe(120000);
      expect(res.body.data.status).toBe('IN_STOCK');
    });

    it('GET /api/v1/inventory/items - should return paginated in-stock items', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/inventory/items?status=IN_STOCK')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].itemCode).toBe('TAG-2026-0001');
    });

    it('GET /api/v1/inventory/items/by-code/:code - should look up tag for POS scan', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/inventory/items/by-code/TAG-2026-0001')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.itemCode).toBe('TAG-2026-0001');
    });
  });

  describe('Stock Summary & Movement Ledger', () => {
    it('GET /api/v1/inventory/summary - should return current stock valuation & breakdown', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/inventory/summary')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalInStockItems).toBe(1);
      expect(res.body.data.totalValuation).toBe(120000);
      expect(res.body.data.valuationMethod).toContain('Specific Identification');
    });

    it('GET /api/v1/inventory/movements - should return auditable stock movements', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/inventory/movements')
        .set('Cookie', adminSessionCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].movementType).toBe('PURCHASE_INWARD');
    });
  });
});
