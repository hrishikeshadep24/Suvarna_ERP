import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ProfitabilityService } from './profitability.service';
import { PrismaService } from '../../prisma.service';

describe('ProfitabilityService', () => {
  let service: ProfitabilityService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      salesInvoice: {
        findMany: vi.fn().mockResolvedValue([]),
      },
      expense: {
        findMany: vi.fn().mockResolvedValue([]),
      },
      return: {
        findMany: vi.fn().mockResolvedValue([]),
      },
    };
    service = new ProfitabilityService(prisma as unknown as PrismaService);
  });

  describe('getProfitabilitySummary', () => {
    it('calculates gross profit, COGS, and separates untracked revenue without distortion', async () => {
      // 2 invoices:
      // Invoice 1: Item A has COGS (tracked)
      // Invoice 2: Item B has NO COGS (untracked - legacy sales)
      prisma.salesInvoice.findMany.mockResolvedValue([
        {
          id: 'inv-1',
          grossItemsAmount: 60000,
          netAmount: 60000,
          items: [
            {
              id: 'item-1',
              totalItemAmount: 60000,
              costOfGoodsSold: 50000, // COGS = 50,000, Profit = 10,000
            },
          ],
        },
        {
          id: 'inv-2',
          grossItemsAmount: 40000,
          netAmount: 40000,
          items: [
            {
              id: 'item-2',
              totalItemAmount: 40000,
              costOfGoodsSold: null, // Untracked legacy sale
            },
          ],
        },
      ]);

      prisma.expense.findMany.mockResolvedValue([
        { amount: 3000 },
        { amount: 2000 },
      ]);
      prisma.return.findMany.mockResolvedValue([]);

      const summary = await service.getProfitabilitySummary();

      expect(summary.grossSales).toBe(100000);
      expect(summary.trackedSalesRevenue).toBe(60000);
      expect(summary.untrackedSalesRevenue).toBe(40000);
      expect(summary.costOfGoodsSold).toBe(50000);
      expect(summary.grossProfit).toBe(10000); // 60,000 - 50,000
      expect(summary.grossMarginPercentage).toBe(16.67); // (10,000 / 60,000) * 100
      expect(summary.totalOperatingExpenses).toBe(5000);
      expect(summary.netOperatingResult).toBe(5000); // 10,000 - 5,000
      expect(summary.trackedItemsCount).toBe(1);
      expect(summary.untrackedItemsCount).toBe(1);
      expect(summary.costingMethod).toBe('SPECIFIC_IDENTIFICATION');
    });

    it('nets out active returns accurately across tracked and untracked sales (D1 regression)', async () => {
      // Invoice 1: Tracked item sold for 1,00,000 with COGS 80,000
      // Invoice 2: Untracked item sold for 50,000
      prisma.salesInvoice.findMany.mockResolvedValue([
        {
          id: 'inv-1',
          grossItemsAmount: 100000,
          netAmount: 100000,
          items: [
            {
              id: 'item-1',
              totalItemAmount: 100000,
              costOfGoodsSold: 80000,
            },
          ],
        },
        {
          id: 'inv-2',
          grossItemsAmount: 50000,
          netAmount: 50000,
          items: [
            {
              id: 'item-2',
              totalItemAmount: 50000,
              costOfGoodsSold: null,
            },
          ],
        },
      ]);

      // Returns:
      // Return 1: Returns tracked item-1 completely (1,00,000) -> should deduct 1,00,000 tracked revenue & 80,000 COGS
      // Return 2: Returns 20,000 of untracked item-2 -> should deduct 20,000 untracked revenue, COGS unchanged
      prisma.return.findMany.mockResolvedValue([
        {
          id: 'ret-1',
          returnAmount: 100000,
          returnDate: new Date('2026-10-15'),
          items: [
            {
              id: 'ret-item-1',
              returnAmount: 100000,
              invoiceItemId: 'item-1',
              invoiceItem: {
                id: 'item-1',
                totalItemAmount: 100000,
                costOfGoodsSold: 80000,
              },
            },
          ],
        },
        {
          id: 'ret-2',
          returnAmount: 20000,
          returnDate: new Date('2026-10-16'),
          items: [
            {
              id: 'ret-item-2',
              returnAmount: 20000,
              invoiceItemId: 'item-2',
              invoiceItem: {
                id: 'item-2',
                totalItemAmount: 50000,
                costOfGoodsSold: null,
              },
            },
          ],
        },
      ]);

      prisma.expense.findMany.mockResolvedValue([{ amount: 5000 }]);

      const summary = await service.getProfitabilitySummary();

      // Net calculations:
      // Tracked revenue: 1,00,000 - 1,00,000 = 0
      // Untracked revenue: 50,000 - 20,000 = 30,000
      // COGS: 80,000 - 80,000 = 0
      // Net sales revenue: 150,000 - 120,000 = 30,000
      // Gross Profit: 0 - 0 = 0
      // Net operating result: 0 - 5000 = -5000
      expect(summary.trackedSalesRevenue).toBe(0);
      expect(summary.untrackedSalesRevenue).toBe(30000);
      expect(summary.costOfGoodsSold).toBe(0);
      expect(summary.netSalesRevenue).toBe(30000);
      expect(summary.grossProfit).toBe(0);
      expect(summary.netOperatingResult).toBe(-5000);
    });

    it('handles zero sales gracefully without division by zero', async () => {
      prisma.salesInvoice.findMany.mockResolvedValue([]);
      prisma.expense.findMany.mockResolvedValue([]);
      prisma.return.findMany.mockResolvedValue([]);

      const summary = await service.getProfitabilitySummary();

      expect(summary.grossSales).toBe(0);
      expect(summary.grossProfit).toBe(0);
      expect(summary.grossMarginPercentage).toBe(0);
      expect(summary.netOperatingResult).toBe(0);
      expect(summary.netMarginPercentage).toBe(0);
    });
  });

  describe('getCategoryProfitability', () => {
    it('aggregates category margins cleanly separating tracked and untracked sales', async () => {
      prisma.salesInvoice.findMany.mockResolvedValue([
        {
          id: 'inv-1',
          items: [
            {
              categoryId: 'cat-1',
              categoryName: 'Gold Bangles',
              metalType: 'GOLD',
              totalItemAmount: 50000,
              costOfGoodsSold: 42000,
            },
            {
              categoryId: 'cat-1',
              categoryName: 'Gold Bangles',
              metalType: 'GOLD',
              totalItemAmount: 20000,
              costOfGoodsSold: null,
            },
          ],
        },
      ]);
      prisma.return.findMany.mockResolvedValue([]);

      const breakdown = await service.getCategoryProfitability();

      expect(breakdown.length).toBe(1);
      expect(breakdown[0].categoryName).toBe('Gold Bangles');
      expect(breakdown[0].totalRevenue).toBe(70000);
      expect(breakdown[0].trackedRevenue).toBe(50000);
      expect(breakdown[0].untrackedRevenue).toBe(20000);
      expect(breakdown[0].cogs).toBe(42000);
      expect(breakdown[0].grossProfit).toBe(8000);
      expect(breakdown[0].grossMarginPercentage).toBe(16);
    });

    it('nets out category returns from tracked revenue and COGS (D1 regression)', async () => {
      prisma.salesInvoice.findMany.mockResolvedValue([
        {
          id: 'inv-1',
          items: [
            {
              categoryId: 'cat-1',
              categoryName: 'Gold Bangles',
              metalType: 'GOLD',
              totalItemAmount: 100000,
              costOfGoodsSold: 85000,
            },
          ],
        },
      ]);

      prisma.return.findMany.mockResolvedValue([
        {
          id: 'ret-1',
          returnAmount: 40000,
          items: [
            {
              returnAmount: 40000,
              invoiceItemId: 'item-1',
              invoiceItem: {
                categoryId: 'cat-1',
                categoryName: 'Gold Bangles',
                metalType: 'GOLD',
                totalItemAmount: 100000,
                costOfGoodsSold: 85000,
              },
            },
          ],
        },
      ]);

      const breakdown = await service.getCategoryProfitability();

      expect(breakdown.length).toBe(1);
      expect(breakdown[0].categoryName).toBe('Gold Bangles');
      // Returned 40% of 100,000 -> 60,000 remaining tracked revenue
      // COGS deducted: 40% of 85,000 = 34,000 -> 51,000 remaining COGS
      // Gross profit: 60,000 - 51,000 = 9,000
      expect(breakdown[0].trackedRevenue).toBe(60000);
      expect(breakdown[0].cogs).toBe(51000);
      expect(breakdown[0].grossProfit).toBe(9000);
      expect(breakdown[0].grossMarginPercentage).toBe(15);
    });
  });

  describe('getProfitabilityTrends', () => {
    it('nets out returns from trend buckets (D1 regression)', async () => {
      prisma.salesInvoice.findMany.mockResolvedValue([
        {
          id: 'inv-1',
          invoiceDate: new Date('2026-10-05'),
          grossItemsAmount: 100000,
          items: [
            {
              id: 'item-1',
              totalItemAmount: 100000,
              costOfGoodsSold: 70000,
            },
          ],
        },
      ]);

      prisma.expense.findMany.mockResolvedValue([
        {
          expenseDate: new Date('2026-10-10'),
          amount: 5000,
        },
      ]);

      prisma.return.findMany.mockResolvedValue([
        {
          id: 'ret-1',
          returnDate: new Date('2026-10-20'),
          returnAmount: 20000,
          items: [
            {
              returnAmount: 20000,
              invoiceItem: {
                totalItemAmount: 100000,
                costOfGoodsSold: 70000,
              },
            },
          ],
        },
      ]);

      const trends = await service.getProfitabilityTrends('2026-10-01', '2026-10-31', 'month');

      expect(trends.trends.length).toBe(1);
      const point = trends.trends[0];
      expect(point.period).toBe('2026-10');
      // Tracked sales: 100,000 - 20,000 = 80,000
      // COGS: 70,000 - (0.2 * 70,000 = 14,000) = 56,000
      // Gross profit: 80,000 - 56,000 = 24,000
      // Operating expenses: 5,000
      // Net operating result: 24,000 - 5,000 = 19,000
      expect(point.trackedSales).toBe(80000);
      expect(point.cogs).toBe(56000);
      expect(point.grossProfit).toBe(24000);
      expect(point.operatingExpenses).toBe(5000);
      expect(point.netOperatingResult).toBe(19000);
    });
  });
});
