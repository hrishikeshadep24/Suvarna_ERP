import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AnalyticsService } from './analytics.service';
import { BadRequestException } from '@nestjs/common';
import {
  roundCurrency,
  roundWeight,
  roundPercentage,
  parseDateRange,
  formatDateKey,
} from './analytics.calculator';

describe('AnalyticsCalculator', () => {
  it('should accurately round currency to 2 decimal places', () => {
    expect(roundCurrency(1234.567)).toBe(1234.57);
    expect(roundCurrency(1234.564)).toBe(1234.56);
    expect(roundCurrency(0.1 + 0.2)).toBe(0.3);
  });

  it('should accurately round precious metal weights to 3 decimal places (milligrams)', () => {
    expect(roundWeight(5.1234)).toBe(5.123);
    expect(roundWeight(5.1238)).toBe(5.124);
    expect(roundWeight(0.001)).toBe(0.001);
  });

  it('should accurately round percentage to 1 decimal place', () => {
    expect(roundPercentage(33.333)).toBe(33.3);
    expect(roundPercentage(66.666)).toBe(66.7);
  });

  it('should parse inclusive date ranges correctly for YYYY-MM-DD', () => {
    const { start, end } = parseDateRange('2026-10-01', '2026-10-22');
    expect(start?.toISOString()).toContain('2026-10-01T00:00:00.000');
    expect(end?.toISOString()).toContain('2026-10-22T23:59:59.999');
  });

  it('should reject invalid date range where startDate > endDate', () => {
    expect(() => parseDateRange('2026-10-25', '2026-10-20')).toThrow(BadRequestException);
  });

  it('should reject unparseable date strings', () => {
    expect(() => parseDateRange('invalid-date', '2026-10-20')).toThrow(BadRequestException);
    expect(() => parseDateRange('2026-10-01', 'not-a-date')).toThrow(BadRequestException);
  });

  it('should format date keys correctly for daily and monthly grouping', () => {
    const d = new Date('2026-10-05T14:30:00Z');
    expect(formatDateKey(d, 'day')).toBe('2026-10-05');
    expect(formatDateKey(d, 'month')).toBe('2026-10');
  });
});

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      salesInvoice: {
        findMany: vi.fn(),
        count: vi.fn(),
        groupBy: vi.fn().mockResolvedValue([]),
      },
      customer: {
        count: vi.fn().mockResolvedValue(10),
      },
      return: {
        findMany: vi.fn(),
      },
      paymentReceipt: {
        findMany: vi.fn(),
      },
      refund: {
        findMany: vi.fn(),
      },
    };
    service = new AnalyticsService(mockPrisma);
  });

  describe('getSummary', () => {
    it('should aggregate valid active invoices and subtract active returns', async () => {
      const mockInvoices = [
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
          items: [
            {
              discountAmount: '1000.00',
              netWeight: '10.500',
              grossWeight: '11.000',
              stoneWeight: '0.500',
            },
          ],
        },
        {
          id: 'inv-2',
          grossItemsAmount: '50000.00',
          totalDiscount: '0.00',
          overallDiscountAmount: '0.00',
          taxableAmount: '50000.00',
          cgstAmount: '750.00',
          sgstAmount: '750.00',
          igstAmount: '0.00',
          totalTaxAmount: '1500.00',
          roundOff: '0.00',
          netAmount: '51500.00',
          oldGoldDeduction: '0.00',
          status: 'ACTIVE',
          isCurrent: true,
          items: [
            {
              discountAmount: '0.00',
              netWeight: '5.250',
              grossWeight: '5.250',
              stoneWeight: '0.000',
            },
          ],
        },
      ];

      const mockReturns = [
        {
          id: 'ret-1',
          returnAmount: '15000.00',
          status: 'ACTIVE',
          items: [
            {
              returnWeight: '1.500',
            },
          ],
        },
      ];

      mockPrisma.salesInvoice.findMany.mockResolvedValue(mockInvoices);
      mockPrisma.salesInvoice.count.mockResolvedValue(1); // 1 invalid bill
      mockPrisma.return.findMany.mockResolvedValue(mockReturns);

      const summary = await service.getSummary({
        startDate: '2026-10-01',
        endDate: '2026-10-22',
      });

      expect(mockPrisma.salesInvoice.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'ACTIVE',
            isCurrent: true,
          }),
        }),
      );

      expect(mockPrisma.salesInvoice.count).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: { in: ['INVALID', 'INVALIDATED'] },
          }),
        }),
      );

      expect(summary.totalValidBills).toBe(2);
      expect(summary.invalidBillsCount).toBe(1);
      expect(summary.grossSalesRevenue).toBe(150000);
      expect(summary.totalDiscount).toBe(2000);
      expect(summary.taxableAmount).toBe(148000);
      expect(summary.totalTaxAmount).toBe(4440);
      expect(summary.cgstAmount).toBe(2220);
      expect(summary.sgstAmount).toBe(2220);
      expect(summary.netSalesRevenue).toBe(152440);
      expect(summary.oldGoldDeduction).toBe(5000);
      expect(summary.totalItemsCount).toBe(2);
      expect(summary.totalNetWeightGrams).toBe(15.75);
      expect(summary.totalGrossWeightGrams).toBe(16.25);
      expect(summary.totalStoneWeightGrams).toBe(0.5);

      // Returns & Net Revenue After Returns
      expect(summary.totalReturnsAmount).toBe(15000);
      expect(summary.totalReturnsCount).toBe(1);
      expect(summary.totalReturnedWeightGrams).toBe(1.5);
      expect(summary.netRevenueAfterReturns).toBe(137440); // 152440 - 15000
    });

    it('REGRESSION: should count invoices with status INVALIDATED in invalidBillsCount and pass date filters', async () => {
      mockPrisma.salesInvoice.findMany.mockResolvedValue([]);
      mockPrisma.salesInvoice.count.mockResolvedValue(9);
      mockPrisma.return.findMany.mockResolvedValue([]);

      const summary = await service.getSummary({
        startDate: '2026-10-01',
        endDate: '2026-10-22',
      });

      expect(mockPrisma.salesInvoice.count).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: { in: ['INVALID', 'INVALIDATED'] },
            invoiceDate: expect.objectContaining({
              gte: expect.any(Date),
              lte: expect.any(Date),
            }),
          }),
        }),
      );
      expect(summary.invalidBillsCount).toBe(9);
      expect(summary.totalValidBills).toBe(0);
      expect(summary.grossSalesRevenue).toBe(0);
      expect(summary.netSalesRevenue).toBe(0);
    });

    it('REGRESSION: should ensure invalidated invoices are excluded from valid sales aggregation', async () => {
      mockPrisma.salesInvoice.findMany.mockResolvedValue([]);
      mockPrisma.salesInvoice.count.mockResolvedValue(5);
      mockPrisma.return.findMany.mockResolvedValue([]);

      await service.getSummary();

      // Verify the query for valid invoices strictly requires status: 'ACTIVE' and isCurrent: true
      const findManyCall = mockPrisma.salesInvoice.findMany.mock.calls[0][0];
      expect(findManyCall.where.status).toBe('ACTIVE');
      expect(findManyCall.where.isCurrent).toBe(true);

      // Verify count query includes both INVALID and INVALIDATED
      const countCall = mockPrisma.salesInvoice.count.mock.calls[0][0];
      expect(countCall.where.status).toEqual({ in: ['INVALID', 'INVALIDATED'] });
    });
  });

  describe('getCategoriesAnalytics', () => {
    it('should aggregate item weights and revenues per category and include returns', async () => {
      const mockInvoices = [
        {
          id: 'inv-1',
          items: [
            {
              id: 'item-1',
              categoryId: 'cat-ring',
              categoryName: 'Ring',
              metalType: 'GOLD',
              grossWeight: '5.500',
              netWeight: '5.000',
              stoneWeight: '0.500',
              totalItemAmount: '37000.00',
            },
            {
              id: 'item-2',
              categoryId: 'cat-chain',
              categoryName: 'Chain',
              metalType: 'GOLD',
              grossWeight: '10.000',
              netWeight: '10.000',
              stoneWeight: '0.000',
              totalItemAmount: '74000.00',
            },
          ],
        },
      ];

      const mockReturns = [
        {
          id: 'ret-1',
          items: [
            {
              returnAmount: '10000.00',
              returnWeight: '1.200',
              invoiceItem: {
                categoryId: 'cat-ring',
                categoryName: 'Ring',
              },
            },
          ],
        },
      ];

      mockPrisma.salesInvoice.findMany.mockResolvedValue(mockInvoices);
      mockPrisma.return.findMany.mockResolvedValue(mockReturns);

      const result = await service.getCategoriesAnalytics();

      expect(result.categories).toHaveLength(2);
      // Chain has 74000 > Ring 37000, so Chain comes first
      expect(result.categories[0].categoryName).toBe('Chain');
      expect(result.categories[0].totalRevenue).toBe(74000);
      expect(result.categories[0].totalNetWeight).toBe(10);
      expect(result.categories[0].revenuePercentage).toBe(66.7); // 74000 / 111000

      expect(result.categories[1].categoryName).toBe('Ring');
      expect(result.categories[1].totalRevenue).toBe(37000);
      expect(result.categories[1].returnedAmount).toBe(10000);
      expect(result.categories[1].returnedWeight).toBe(1.2);
      expect(result.categories[1].netRevenue).toBe(27000); // 37000 - 10000
      expect(result.categories[1].revenuePercentage).toBe(33.3); // 37000 / 111000

      expect(result.totalRevenue).toBe(111000);
      expect(result.totalReturnsAmount).toBe(10000);
      expect(result.netRevenueAfterReturns).toBe(101000);
    });
  });

  describe('getRevenueTrends', () => {
    it('should aggregate sales and returns by day in chronological order', async () => {
      const mockInvoices = [
        {
          invoiceDate: new Date('2026-10-20T10:00:00Z'),
          grossItemsAmount: '50000.00',
          totalDiscount: '1000.00',
          taxableAmount: '49000.00',
          totalTaxAmount: '1470.00',
          netAmount: '50470.00',
          items: [{ netWeight: '7.000' }],
        },
        {
          invoiceDate: new Date('2026-10-21T11:00:00Z'),
          grossItemsAmount: '30000.00',
          totalDiscount: '0.00',
          taxableAmount: '30000.00',
          totalTaxAmount: '900.00',
          netAmount: '30900.00',
          items: [{ netWeight: '4.000' }],
        },
      ];

      const mockReturns = [
        {
          returnDate: new Date('2026-10-21T15:00:00Z'),
          returnAmount: '5000.00',
        },
      ];

      mockPrisma.salesInvoice.findMany.mockResolvedValue(mockInvoices);
      mockPrisma.return.findMany.mockResolvedValue(mockReturns);

      const trendsResult = await service.getRevenueTrends({ groupBy: 'day' });

      expect(trendsResult.trends).toHaveLength(2);
      expect(trendsResult.trends[0].date).toBe('2026-10-20');
      expect(trendsResult.trends[0].netSales).toBe(50470);
      expect(trendsResult.trends[0].returnsAmount).toBe(0);
      expect(trendsResult.trends[0].netRevenueAfterReturns).toBe(50470);

      expect(trendsResult.trends[1].date).toBe('2026-10-21');
      expect(trendsResult.trends[1].netSales).toBe(30900);
      expect(trendsResult.trends[1].returnsAmount).toBe(5000);
      expect(trendsResult.trends[1].netRevenueAfterReturns).toBe(25900);
    });

    it('should aggregate sales by month when groupBy=month', async () => {
      const mockInvoices = [
        {
          invoiceDate: new Date('2026-09-15T10:00:00Z'),
          grossItemsAmount: '40000.00',
          totalDiscount: '0.00',
          taxableAmount: '40000.00',
          totalTaxAmount: '1200.00',
          netAmount: '41200.00',
          items: [{ netWeight: '5.000' }],
        },
        {
          invoiceDate: new Date('2026-10-10T10:00:00Z'),
          grossItemsAmount: '60000.00',
          totalDiscount: '0.00',
          taxableAmount: '60000.00',
          totalTaxAmount: '1800.00',
          netAmount: '61800.00',
          items: [{ netWeight: '8.000' }],
        },
      ];

      mockPrisma.salesInvoice.findMany.mockResolvedValue(mockInvoices);
      mockPrisma.return.findMany.mockResolvedValue([]);

      const trendsResult = await service.getRevenueTrends({ groupBy: 'month' });

      expect(trendsResult.trends).toHaveLength(2);
      expect(trendsResult.trends[0].date).toBe('2026-09');
      expect(trendsResult.trends[0].netSales).toBe(41200);

      expect(trendsResult.trends[1].date).toBe('2026-10');
      expect(trendsResult.trends[1].netSales).toBe(61800);
    });
  });

  describe('getPaymentMethods', () => {
    it('should break down collections by payment mode and report customer credit separately', async () => {
      const mockReceipts = [
        { paymentMode: 'CASH', amount: '50000.00' },
        { paymentMode: 'CASH', amount: '25000.00' },
        { paymentMode: 'UPI', amount: '40000.00' },
        { paymentMode: 'CARD', amount: '30000.00' },
      ];

      const mockRefunds = [
        { paymentMethod: 'CASH', amount: '5000.00' },
      ];

      const mockCreditInvoices = [
        { balanceAmount: '12000.00' },
      ];

      const mockStoreCreditReturns = [
        { returnAmount: '8000.00' },
      ];

      mockPrisma.paymentReceipt.findMany.mockResolvedValue(mockReceipts);
      mockPrisma.refund.findMany.mockResolvedValue(mockRefunds);
      mockPrisma.salesInvoice.findMany.mockResolvedValue(mockCreditInvoices);
      mockPrisma.return.findMany.mockResolvedValue(mockStoreCreditReturns);

      const result = await service.getPaymentMethods();

      const cashMethod = result.methods.find((m) => m.method === 'CASH');
      expect(cashMethod).toBeDefined();
      expect(cashMethod?.grossAmount).toBe(75000);
      expect(cashMethod?.refundedAmount).toBe(5000);
      expect(cashMethod?.netAmount).toBe(70000);
      expect(cashMethod?.transactionsCount).toBe(2);

      const upiMethod = result.methods.find((m) => m.method === 'UPI');
      expect(upiMethod?.netAmount).toBe(40000);

      const cardMethod = result.methods.find((m) => m.method === 'CARD');
      expect(cardMethod?.netAmount).toBe(30000);

      expect(result.totalCollected).toBe(145000); // 75000 + 40000 + 30000
      expect(result.totalRefunded).toBe(5000);
      expect(result.netCollected).toBe(140000);

      // Verify customer credit is in creditSummary, not in monetary collections
      expect(result.creditSummary.unpaidInvoiceBalance).toBe(12000);
      expect(result.creditSummary.unpaidInvoicesCount).toBe(1);
      expect(result.creditSummary.storeCreditSettledFromReturns).toBe(8000);
      expect(result.creditSummary.storeCreditReturnsCount).toBe(1);
    });
  });

  describe('Category & Metal Intelligence', () => {
    it('should calculate best sellers and metal & purity breakdowns correctly', async () => {
      const mockInvoices = [
        {
          id: 'inv-1',
          invoiceDate: new Date('2026-10-01'),
          items: [
            {
              id: 'it-1',
              categoryName: 'Gold Bangles',
              metalType: 'GOLD',
              purity: '22K',
              netWeight: '20.000',
              grossWeight: '20.500',
              totalItemAmount: '140000.00',
            },
            {
              id: 'it-2',
              categoryName: 'Silver Articles',
              metalType: 'SILVER',
              purity: '925',
              netWeight: '50.000',
              grossWeight: '50.000',
              totalItemAmount: '5000.00',
            },
          ],
        },
      ];

      mockPrisma.salesInvoice.findMany.mockResolvedValue(mockInvoices);
      mockPrisma.return.findMany.mockResolvedValue([]);

      const result = await service.getCategoriesAnalytics();

      expect(result.bestSellingByRevenue?.categoryName).toBe('Gold Bangles');
      expect(result.bestSellingByRevenue?.revenue).toBe(140000);
      expect(result.bestSellingByWeight?.categoryName).toBe('Silver Articles');
      expect(result.bestSellingByWeight?.netWeight).toBe(50);
      expect(result.bestSellingByQuantity?.categoryName).toBe('Gold Bangles');

      expect(result.metalBreakdown).toHaveLength(2);
      expect(result.metalBreakdown?.[0].metalType).toBe('GOLD');
      expect(result.metalBreakdown?.[0].purity).toBe('22K');
      expect(result.metalBreakdown?.[0].revenue).toBe(140000);
      expect(result.metalBreakdown?.[0].revenuePercentage).toBe(96.6); // 140000 / 145000
    });
  });

  describe('getMonthlyPerformance', () => {
    it('should aggregate monthly performance metrics, MoM growth, and customer acquisition', async () => {
      const mockInvoices = [
        {
          id: 'inv-1',
          invoiceNumber: 'INV-001',
          invoiceDate: new Date('2026-09-10'),
          customerId: 'cust-1',
          grossItemsAmount: '50000.00',
          netAmount: '51500.00',
          items: [{ netWeight: '7.000', totalItemAmount: '50000.00', categoryName: 'Gold Bangles' }],
        },
        {
          id: 'inv-2',
          invoiceNumber: 'INV-002',
          invoiceDate: new Date('2026-10-15'),
          customerId: 'cust-1', // Repeat customer in Oct
          grossItemsAmount: '70000.00',
          netAmount: '72100.00',
          items: [{ netWeight: '10.000', totalItemAmount: '70000.00', categoryName: 'Gold Bangles' }],
        },
        {
          id: 'inv-3',
          invoiceNumber: 'INV-003',
          invoiceDate: new Date('2026-10-20'),
          customerId: 'cust-2', // New customer in Oct
          grossItemsAmount: '30000.00',
          netAmount: '30900.00',
          items: [{ netWeight: '4.000', totalItemAmount: '30000.00', categoryName: 'Silver Coins' }],
        },
      ];

      const mockReturns = [
        {
          id: 'ret-1',
          returnDate: new Date('2026-10-22'),
          returnAmount: '5000.00',
        },
      ];

      mockPrisma.salesInvoice.findMany.mockResolvedValue(mockInvoices);
      mockPrisma.return.findMany.mockResolvedValue(mockReturns);
      mockPrisma.salesInvoice.groupBy.mockResolvedValue([
        { customerId: 'cust-1', _min: { invoiceDate: new Date('2026-09-10') } },
        { customerId: 'cust-2', _min: { invoiceDate: new Date('2026-10-20') } },
      ]);

      const result = await service.getMonthlyPerformance();

      expect(result.months).toHaveLength(2);

      // September
      const sep = result.months[0];
      expect(sep.month).toBe('2026-09');
      expect(sep.netSales).toBe(51500);
      expect(sep.billsCount).toBe(1);
      expect(sep.averageBillValue).toBe(51500);
      expect(sep.uniqueCustomersCount).toBe(1);
      expect(sep.newCustomersCount).toBe(1);
      expect(sep.repeatCustomersCount).toBe(0);
      expect(sep.momGrowthPercentage).toBeNull();

      // October
      const oct = result.months[1];
      expect(oct.month).toBe('2026-10');
      expect(oct.netSales).toBe(103000); // 72100 + 30900
      expect(oct.billsCount).toBe(2);
      expect(oct.averageBillValue).toBe(51500);
      expect(oct.uniqueCustomersCount).toBe(2);
      expect(oct.newCustomersCount).toBe(1); // cust-2
      expect(oct.repeatCustomersCount).toBe(1); // cust-1
      expect(oct.returnsAmount).toBe(5000);
      expect(oct.returnRatePercentage).toBe(5.0); // 5000 / 100000 gross * 100
      expect(oct.momGrowthPercentage).toBe(100.0); // (103000 - 51500)/51500 * 100

      // High / Low months
      expect(result.highestRevenueMonth?.month).toBe('2026-10');
      expect(result.lowestRevenueMonth?.month).toBe('2026-09');
      expect(result.averageMonthlyRevenue).toBe(77250);
    });
  });

  describe('getCustomerRetention', () => {
    it('should calculate repeat purchase rate, frequency, interval, and lapsed opportunities', async () => {
      const now = new Date();
      const sixtyFiveDaysAgo = new Date(now.getTime() - 65 * 24 * 60 * 60 * 1000);
      const seventyDaysAgo = new Date(now.getTime() - 70 * 24 * 60 * 60 * 1000);
      const tenDaysAgo = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);

      const mockInvoices = [
        {
          id: 'inv-1',
          invoiceNumber: 'INV-1',
          invoiceDate: seventyDaysAgo,
          netAmount: '60000.00',
          customerId: 'cust-lapsed',
          customer: { id: 'cust-lapsed', name: 'Rajesh Sharma' },
        },
        {
          id: 'inv-2',
          invoiceNumber: 'INV-2',
          invoiceDate: sixtyFiveDaysAgo,
          netAmount: '40000.00',
          customerId: 'cust-lapsed',
          customer: { id: 'cust-lapsed', name: 'Rajesh Sharma' },
        },
        {
          id: 'inv-3',
          invoiceNumber: 'INV-3',
          invoiceDate: tenDaysAgo,
          netAmount: '80000.00',
          customerId: 'cust-active',
          customer: { id: 'cust-active', name: 'Priya Patel' },
        },
      ];

      mockPrisma.salesInvoice.findMany.mockResolvedValue(mockInvoices);
      mockPrisma.customer.count.mockResolvedValue(5);

      const result = await service.getCustomerRetention({ inactivityThresholdDays: 60 });

      expect(result.purchasingCustomersCount).toBe(2);
      expect(result.repeatCustomersCount).toBe(1); // cust-lapsed has 2 purchases
      expect(result.repeatPurchaseRate).toBe(50.0); // 1 / 2 * 100
      expect(result.purchaseFrequency).toBe(1.5); // 3 bills / 2 customers

      // Lapsed customer opportunity
      expect(result.potentialLapsedOpportunities.length).toBeGreaterThanOrEqual(1);
      const lapsed = result.potentialLapsedOpportunities[0];
      expect(lapsed.customerId).toBe('cust-lapsed');
      expect(lapsed.customerName).toBe('Rajesh Sharma');
      expect(lapsed.lifetimeSalesValue).toBe(100000); // 60000 + 40000
      expect(lapsed.totalPurchasesCount).toBe(2);
      expect(lapsed.suggestedFollowUpReason).toContain('Inactive for');
    });
  });

  describe('getBusinessActionCentre', () => {
    it('should generate evidence-backed insights, measurable targets, and disclaimers', async () => {
      mockPrisma.salesInvoice.findMany.mockResolvedValue([]);
      mockPrisma.salesInvoice.count.mockResolvedValue(0);
      mockPrisma.return.findMany.mockResolvedValue([]);
      mockPrisma.paymentReceipt.findMany.mockResolvedValue([]);
      mockPrisma.refund.findMany.mockResolvedValue([]);
      mockPrisma.customer.count.mockResolvedValue(10);

      const result = await service.getBusinessActionCentre();

      expect(result).toBeDefined();
      expect(result.disclaimers.profitDisclaimer).toContain('Cost of Goods Sold (COGS)');
      expect(result.disclaimers.inventoryDisclaimer).toContain('Stock-on-hand');
    });
  });
});
