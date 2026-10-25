import { describe, it, expect, beforeEach, vi } from 'vitest';
import { InventoryService } from './inventory.service';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { UserRole, UserDto } from '@jewellery-erp/shared';

describe('InventoryService', () => {
  let service: InventoryService;
  let mockPrisma: any;

  const mockUser: UserDto = {
    id: 'user-admin',
    name: 'Admin User',
    email: 'admin@suvarna.com',
    role: UserRole.ADMIN,
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  beforeEach(() => {
    mockPrisma = {
      supplier: {
        count: vi.fn().mockResolvedValue(0),
        findUnique: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
      },
      inventoryItem: {
        count: vi.fn().mockResolvedValue(0),
        findUnique: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      stockMovement: {
        count: vi.fn().mockResolvedValue(0),
        create: vi.fn(),
        findMany: vi.fn(),
      },
      $transaction: vi.fn((callback) => callback(mockPrisma)),
    };

    service = new InventoryService(mockPrisma);
  });

  describe('Supplier Management', () => {
    it('should create a new supplier with generated code SUP-YYYY-0001', async () => {
      mockPrisma.supplier.findUnique.mockResolvedValue(null);
      mockPrisma.supplier.create.mockImplementation(({ data }: any) => ({
        id: 'sup-1',
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      const res = await service.createSupplier({
        name: 'Vaidya Bullion Traders',
        contactPerson: 'Kishore Vaidya',
        phone: '9876543210',
        openingBalance: 50000,
      });

      expect(res.name).toBe('Vaidya Bullion Traders');
      expect(res.supplierCode).toContain('SUP-');
      expect(res.openingBalance).toBe(50000);
      expect(mockPrisma.supplier.create).toHaveBeenCalled();
    });

    it('should throw ConflictException if supplier code already exists', async () => {
      mockPrisma.supplier.findUnique.mockResolvedValue({ id: 'sup-1' });

      await expect(
        service.createSupplier({
          name: 'Duplicate Supplier',
          supplierCode: 'SUP-EXISTING',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('Inward Items & Costing', () => {
    it('should reject invalid weights (net > gross or weight <= 0)', async () => {
      await expect(
        service.inwardItem(
          {
            categoryName: 'Gold Ring',
            description: '22K Plain Ring',
            purity: '22K',
            grossWeight: 5.0,
            netWeight: 6.0, // net > gross
          },
          mockUser,
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.inwardItem(
          {
            categoryName: 'Gold Ring',
            description: '22K Plain Ring',
            purity: '22K',
            grossWeight: 0,
            netWeight: 0,
          },
          mockUser,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should calculate Specific Identification acquisition cost and create PURCHASE_INWARD movement', async () => {
      mockPrisma.inventoryItem.findUnique.mockResolvedValue(null);
      mockPrisma.inventoryItem.create.mockImplementation(({ data }: any) => ({
        id: 'item-1',
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      mockPrisma.stockMovement.create.mockImplementation(({ data }: any) => ({
        id: 'mov-1',
        ...data,
        createdAt: new Date(),
      }));

      const res = await service.inwardItem(
        {
          categoryName: 'Gold Chain',
          metalType: 'GOLD',
          purity: '22K',
          description: '22K Men Rope Chain',
          grossWeight: 10.5,
          netWeight: 10.0,
          stoneWeight: 0.5,
          metalCostPerGram: 6000,
          makingChargeCost: 3500,
          stoneCost: 500,
        },
        mockUser,
      );

      // Expected cost: (10.0g * 6000) + 3500 + 500 = 64000
      expect(res.totalPurchaseCost).toBe(64000);
      expect(res.status).toBe('IN_STOCK');
      expect(res.itemCode).toContain('TAG-');

      expect(mockPrisma.stockMovement.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            movementType: 'PURCHASE_INWARD',
            quantityChange: 1,
            unitCost: 64000,
          }),
        }),
      );
    });
  });

  describe('Stock Adjustment & Integrity', () => {
    it('should throw BadRequestException if adjustment would result in negative stock', async () => {
      mockPrisma.inventoryItem.findUnique.mockResolvedValue({
        id: 'item-1',
        quantity: 1,
        grossWeight: 10.0,
        netWeight: 10.0,
        status: 'IN_STOCK',
      });

      await expect(
        service.adjustStock(
          {
            inventoryItemId: 'item-1',
            adjustmentType: 'ADJUSTMENT_REDUCE',
            quantityChange: 5, // 1 - 5 = -4 (invalid)
            reason: 'Audit correction',
          },
          mockUser,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should update status and record DAMAGED movement', async () => {
      mockPrisma.inventoryItem.findUnique.mockResolvedValue({
        id: 'item-1',
        itemCode: 'TAG-001',
        description: 'Bangle',
        categoryName: 'Bangles',
        quantity: 1,
        grossWeight: 15.0,
        netWeight: 15.0,
        totalPurchaseCost: 90000,
        status: 'IN_STOCK',
      });
      mockPrisma.inventoryItem.update.mockResolvedValue({ id: 'item-1' });
      mockPrisma.stockMovement.create.mockImplementation(({ data }: any) => ({
        id: 'mov-1',
        ...data,
        movementDate: new Date(),
        createdAt: new Date(),
      }));

      const res = await service.adjustStock(
        {
          inventoryItemId: 'item-1',
          adjustmentType: 'DAMAGED',
          reason: 'Crushed clasp during display',
        },
        mockUser,
      );

      expect(res.movementType).toBe('DAMAGED');
      expect(mockPrisma.inventoryItem.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: 'DAMAGED',
          }),
        }),
      );
    });
  });

  describe('Inventory Valuation & Dashboard Summary', () => {
    it('should aggregate stock by metal, purity, and compute valuation using Specific Identification', async () => {
      const ninetyFiveDaysAgo = new Date(Date.now() - 95 * 24 * 60 * 60 * 1000);
      const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);

      mockPrisma.inventoryItem.findMany.mockResolvedValue([
        {
          id: 'item-1',
          metalType: 'GOLD',
          purity: '22K',
          quantity: 1,
          grossWeight: 10.0,
          netWeight: 10.0,
          totalPurchaseCost: 60000,
          purchaseDate: ninetyFiveDaysAgo, // slow-moving (>90 days)
        },
        {
          id: 'item-2',
          metalType: 'GOLD',
          purity: '22K',
          quantity: 1,
          grossWeight: 5.0,
          netWeight: 5.0,
          totalPurchaseCost: 30000,
          purchaseDate: tenDaysAgo,
        },
        {
          id: 'item-3',
          metalType: 'SILVER',
          purity: '925',
          quantity: 2,
          grossWeight: 50.0,
          netWeight: 50.0,
          totalPurchaseCost: 4000,
          purchaseDate: tenDaysAgo,
        },
      ]);

      const summary = await service.getInventorySummary(90);

      expect(summary.totalInStockItems).toBe(4); // 1 + 1 + 2
      expect(summary.totalInStockNetWeightGrams).toBe(65); // 10 + 5 + 50
      expect(summary.totalValuation).toBe(94000); // 60000 + 30000 + 4000
      expect(summary.slowMovingCount).toBe(1); // item-1 is >90 days old
      expect(summary.valuationMethod).toContain('Specific Identification');

      expect(summary.stockByMetal).toHaveLength(2);
      const gold = summary.stockByMetal.find((m) => m.metalType === 'GOLD' && m.purity === '22K');
      expect(gold?.itemsCount).toBe(2);
      expect(gold?.totalNetWeight).toBe(15);
      expect(gold?.totalValuation).toBe(90000);
    });
  });
});
