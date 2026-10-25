import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AnalyticsController } from './analytics.controller';

describe('AnalyticsController', () => {
  let controller: AnalyticsController;
  let mockAnalyticsService: any;

  beforeEach(() => {
    mockAnalyticsService = {
      getSummary: vi.fn(),
      getCategoriesAnalytics: vi.fn(),
      getRevenueTrends: vi.fn(),
      getPaymentMethods: vi.fn(),
      getMonthlyPerformance: vi.fn(),
      getCustomerRetention: vi.fn(),
      getBusinessActionCentre: vi.fn(),
    };
    controller = new AnalyticsController(mockAnalyticsService);
  });

  it('should return summary wrapped in ApiResponse', async () => {
    const mockSummary = {
      period: { startDate: '2026-10-01', endDate: '2026-10-22' },
      grossSalesRevenue: 100000,
      netSalesRevenue: 98000,
      totalValidBills: 2,
    };
    mockAnalyticsService.getSummary.mockResolvedValue(mockSummary);

    const result = await controller.getSummary('2026-10-01', '2026-10-22');

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockSummary);
    expect(mockAnalyticsService.getSummary).toHaveBeenCalledWith({
      startDate: '2026-10-01',
      endDate: '2026-10-22',
    });
  });

  it('should return category analytics wrapped in ApiResponse', async () => {
    const mockCategories = {
      categories: [{ categoryName: 'Ring', totalRevenue: 50000 }],
      totalRevenue: 50000,
    };
    mockAnalyticsService.getCategoriesAnalytics.mockResolvedValue(mockCategories);

    const result = await controller.getCategories('2026-10-01', '2026-10-22');

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockCategories);
    expect(mockAnalyticsService.getCategoriesAnalytics).toHaveBeenCalledWith({
      startDate: '2026-10-01',
      endDate: '2026-10-22',
    });
  });

  it('should return revenue trends with groupBy parameter', async () => {
    const mockTrends = {
      groupBy: 'day',
      trends: [{ date: '2026-10-21', netSales: 30000 }],
    };
    mockAnalyticsService.getRevenueTrends.mockResolvedValue(mockTrends);

    const result = await controller.getRevenueTrends('2026-10-01', '2026-10-22', 'day');

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockTrends);
    expect(mockAnalyticsService.getRevenueTrends).toHaveBeenCalledWith({
      startDate: '2026-10-01',
      endDate: '2026-10-22',
      groupBy: 'day',
    });
  });

  it('should return payment methods analytics wrapped in ApiResponse', async () => {
    const mockPayment = {
      methods: [{ method: 'CASH', netAmount: 40000 }],
      totalCollected: 40000,
    };
    mockAnalyticsService.getPaymentMethods.mockResolvedValue(mockPayment);

    const result = await controller.getPaymentMethods('2026-10-01', '2026-10-22');

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockPayment);
    expect(mockAnalyticsService.getPaymentMethods).toHaveBeenCalledWith({
      startDate: '2026-10-01',
      endDate: '2026-10-22',
    });
  });

  it('should return monthly performance analytics wrapped in ApiResponse', async () => {
    const mockMonthly = {
      months: [{ month: '2026-10', netSales: 100000 }],
    };
    mockAnalyticsService.getMonthlyPerformance.mockResolvedValue(mockMonthly);

    const result = await controller.getMonthlyPerformance('2026-10-01', '2026-10-22');

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockMonthly);
    expect(mockAnalyticsService.getMonthlyPerformance).toHaveBeenCalledWith({
      startDate: '2026-10-01',
      endDate: '2026-10-22',
    });
  });

  it('should return customer retention analytics wrapped in ApiResponse', async () => {
    const mockRetention = {
      repeatPurchaseRate: 45.5,
      potentialLapsedOpportunities: [],
    };
    mockAnalyticsService.getCustomerRetention.mockResolvedValue(mockRetention);

    const result = await controller.getCustomerRetention('2026-10-01', '2026-10-22', 60);

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockRetention);
    expect(mockAnalyticsService.getCustomerRetention).toHaveBeenCalledWith({
      startDate: '2026-10-01',
      endDate: '2026-10-22',
      inactivityThresholdDays: 60,
    });
  });

  it('should return business action centre wrapped in ApiResponse', async () => {
    const mockActionCentre = {
      insights: [{ id: '1', title: 'Top Category' }],
      suggestedTargets: [],
    };
    mockAnalyticsService.getBusinessActionCentre.mockResolvedValue(mockActionCentre);

    const result = await controller.getBusinessActionCentre('2026-10-01', '2026-10-22');

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockActionCentre);
    expect(mockAnalyticsService.getBusinessActionCentre).toHaveBeenCalledWith({
      startDate: '2026-10-01',
      endDate: '2026-10-22',
    });
  });
});
