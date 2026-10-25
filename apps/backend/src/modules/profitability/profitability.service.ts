import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import {
  ProfitabilitySummaryDto,
  CategoryProfitabilityItemDto,
  ProfitabilityTrendsDto,
  ProfitabilityTrendPointDto,
} from '@jewellery-erp/shared';
import { roundCurrency } from '../analytics/analytics.calculator';

@Injectable()
export class ProfitabilityService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Helper to parse date range
   */
  private parseDateRange(startDate?: string, endDate?: string) {
    let start: Date | undefined;
    let end: Date | undefined;

    if (startDate) {
      start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
    }
    if (endDate) {
      end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
    }

    return { start, end };
  }

  /**
   * 1. Profitability Summary
   */
  async getProfitabilitySummary(
    startDate?: string,
    endDate?: string,
  ): Promise<ProfitabilitySummaryDto> {
    const { start, end } = this.parseDateRange(startDate, endDate);

    const invoiceWhere: any = {
      status: 'ACTIVE',
      isCurrent: true,
    };

    const expenseWhere: any = {};
    const returnWhere: any = {
      status: 'ACTIVE',
    };

    if (start || end) {
      invoiceWhere.invoiceDate = {};
      expenseWhere.expenseDate = {};
      returnWhere.returnDate = {};
      if (start) {
        invoiceWhere.invoiceDate.gte = start;
        expenseWhere.expenseDate.gte = start;
        returnWhere.returnDate.gte = start;
      }
      if (end) {
        invoiceWhere.invoiceDate.lte = end;
        expenseWhere.expenseDate.lte = end;
        returnWhere.returnDate.lte = end;
      }
    }

    const [invoices, expenses, returns] = await Promise.all([
      this.prisma.salesInvoice.findMany({
        where: invoiceWhere,
        include: {
          items: true,
        },
      }),
      this.prisma.expense.findMany({
        where: expenseWhere,
        select: { amount: true },
      }),
      this.prisma.return?.findMany
        ? this.prisma.return.findMany({
            where: returnWhere,
            include: {
              items: {
                include: {
                  invoiceItem: true,
                },
              },
            },
          })
        : Promise.resolve([]),
    ]);

    let grossSales = 0;
    let netSalesRevenue = 0;
    let trackedSalesRevenue = 0;
    let untrackedSalesRevenue = 0;
    let costOfGoodsSold = 0;
    let trackedItemsCount = 0;
    let untrackedItemsCount = 0;

    for (const inv of invoices) {
      grossSales += Number(inv.grossItemsAmount || 0);
      netSalesRevenue += Number(inv.netAmount || 0);

      for (const item of inv.items) {
        const itemAmount = Number(item.totalItemAmount || 0);
        if (item.costOfGoodsSold !== null && item.costOfGoodsSold !== undefined) {
          trackedItemsCount += 1;
          trackedSalesRevenue += itemAmount;
          costOfGoodsSold += Number(item.costOfGoodsSold);
        } else {
          untrackedItemsCount += 1;
          untrackedSalesRevenue += itemAmount;
        }
      }
    }

    // Net out active customer returns
    let totalReturnsAmount = 0;
    for (const ret of returns) {
      totalReturnsAmount += Number(ret.returnAmount || 0);

      for (const item of ret.items) {
        const returnItemAmount = Number(item.returnAmount || 0);
        const invoiceItem = item.invoiceItem;
        if (invoiceItem && invoiceItem.costOfGoodsSold !== null && invoiceItem.costOfGoodsSold !== undefined) {
          const itemTotal = Number(invoiceItem.totalItemAmount || 0);
          const itemCogs = Number(invoiceItem.costOfGoodsSold);
          const cogsDeduct = itemTotal > 0 ? (returnItemAmount / itemTotal) * itemCogs : itemCogs;
          trackedSalesRevenue -= returnItemAmount;
          costOfGoodsSold -= cogsDeduct;
        } else {
          untrackedSalesRevenue -= returnItemAmount;
        }
      }
    }

    const totalOperatingExpenses = roundCurrency(
      expenses.reduce((sum, e) => sum + Number(e.amount), 0),
    );

    totalReturnsAmount = roundCurrency(totalReturnsAmount);
    grossSales = roundCurrency(grossSales);
    netSalesRevenue = roundCurrency(netSalesRevenue - totalReturnsAmount);
    trackedSalesRevenue = roundCurrency(Math.max(0, trackedSalesRevenue));
    untrackedSalesRevenue = roundCurrency(Math.max(0, untrackedSalesRevenue));
    costOfGoodsSold = roundCurrency(Math.max(0, costOfGoodsSold));

    const grossProfit = roundCurrency(trackedSalesRevenue - costOfGoodsSold);
    const grossMarginPercentage =
      trackedSalesRevenue > 0
        ? roundCurrency((grossProfit / trackedSalesRevenue) * 100)
        : 0;

    const netOperatingResult = roundCurrency(grossProfit - totalOperatingExpenses);
    const netMarginPercentage =
      trackedSalesRevenue > 0
        ? roundCurrency((netOperatingResult / trackedSalesRevenue) * 100)
        : 0;

    const totalRevenueSum = trackedSalesRevenue + untrackedSalesRevenue;
    const trackedSalesSharePercentage =
      totalRevenueSum > 0
        ? roundCurrency((trackedSalesRevenue / totalRevenueSum) * 100)
        : 0;

    return {
      period: {
        startDate: startDate || null,
        endDate: endDate || null,
      },
      grossSales,
      netSalesRevenue,
      costOfGoodsSold,
      grossProfit,
      grossMarginPercentage,
      trackedSalesRevenue,
      untrackedSalesRevenue,
      trackedSalesSharePercentage,
      totalOperatingExpenses,
      netOperatingResult,
      netMarginPercentage,
      totalValidBills: invoices.length,
      trackedItemsCount,
      untrackedItemsCount,
      costingMethod: 'SPECIFIC_IDENTIFICATION',
      disclaimer:
        'Historical sales or manual line items without supplier inward tags are classified as untracked. Untracked sales are excluded from COGS to prevent margin distortion.',
    };
  }

  /**
   * 2. Category Profitability Breakdown
   */
  async getCategoryProfitability(
    startDate?: string,
    endDate?: string,
  ): Promise<CategoryProfitabilityItemDto[]> {
    const { start, end } = this.parseDateRange(startDate, endDate);

    const invoiceWhere: any = {
      status: 'ACTIVE',
      isCurrent: true,
    };

    const returnWhere: any = {
      status: 'ACTIVE',
    };

    if (start || end) {
      invoiceWhere.invoiceDate = {};
      returnWhere.returnDate = {};
      if (start) {
        invoiceWhere.invoiceDate.gte = start;
        returnWhere.returnDate.gte = start;
      }
      if (end) {
        invoiceWhere.invoiceDate.lte = end;
        returnWhere.returnDate.lte = end;
      }
    }

    const [invoices, returns] = await Promise.all([
      this.prisma.salesInvoice.findMany({
        where: invoiceWhere,
        include: {
          items: true,
        },
      }),
      this.prisma.return?.findMany
        ? this.prisma.return.findMany({
            where: returnWhere,
            include: {
              items: {
                include: {
                  invoiceItem: true,
                },
              },
            },
          })
        : Promise.resolve([]),
    ]);

    const categoryMap = new Map<
      string,
      {
        categoryId: string | null;
        categoryName: string;
        metalType: string;
        trackedRevenue: number;
        untrackedRevenue: number;
        totalRevenue: number;
        cogs: number;
        itemsCount: number;
      }
    >();

    for (const inv of invoices) {
      for (const item of inv.items) {
        const catKey = item.categoryId || item.categoryName || 'Uncategorized';
        const existing = categoryMap.get(catKey) || {
          categoryId: item.categoryId || null,
          categoryName: item.categoryName || 'Uncategorized',
          metalType: item.metalType || 'GOLD',
          trackedRevenue: 0,
          untrackedRevenue: 0,
          totalRevenue: 0,
          cogs: 0,
          itemsCount: 0,
        };

        const itemAmount = Number(item.totalItemAmount || 0);
        existing.itemsCount += 1;
        existing.totalRevenue = roundCurrency(existing.totalRevenue + itemAmount);

        if (item.costOfGoodsSold !== null && item.costOfGoodsSold !== undefined) {
          existing.trackedRevenue = roundCurrency(existing.trackedRevenue + itemAmount);
          existing.cogs = roundCurrency(existing.cogs + Number(item.costOfGoodsSold));
        } else {
          existing.untrackedRevenue = roundCurrency(existing.untrackedRevenue + itemAmount);
        }

        categoryMap.set(catKey, existing);
      }
    }

    // Net out active customer returns per category
    for (const ret of returns) {
      for (const item of ret.items) {
        const invItem = item.invoiceItem;
        const catKey = invItem?.categoryId || invItem?.categoryName || 'Uncategorized';
        const existing = categoryMap.get(catKey) || {
          categoryId: invItem?.categoryId || null,
          categoryName: invItem?.categoryName || 'Uncategorized',
          metalType: invItem?.metalType || 'GOLD',
          trackedRevenue: 0,
          untrackedRevenue: 0,
          totalRevenue: 0,
          cogs: 0,
          itemsCount: 0,
        };

        const returnItemAmount = Number(item.returnAmount || 0);
        existing.totalRevenue = roundCurrency(existing.totalRevenue - returnItemAmount);

        if (invItem && invItem.costOfGoodsSold !== null && invItem.costOfGoodsSold !== undefined) {
          const itemTotal = Number(invItem.totalItemAmount || 0);
          const itemCogs = Number(invItem.costOfGoodsSold);
          const cogsDeduct = itemTotal > 0 ? (returnItemAmount / itemTotal) * itemCogs : itemCogs;
          existing.trackedRevenue = roundCurrency(existing.trackedRevenue - returnItemAmount);
          existing.cogs = roundCurrency(existing.cogs - cogsDeduct);
        } else {
          existing.untrackedRevenue = roundCurrency(existing.untrackedRevenue - returnItemAmount);
        }

        categoryMap.set(catKey, existing);
      }
    }

    const result: CategoryProfitabilityItemDto[] = Array.from(categoryMap.values()).map(
      (cat) => {
        const trackedRevenue = Math.max(0, cat.trackedRevenue);
        const untrackedRevenue = Math.max(0, cat.untrackedRevenue);
        const totalRevenue = Math.max(0, cat.totalRevenue);
        const cogs = Math.max(0, cat.cogs);
        const grossProfit = roundCurrency(trackedRevenue - cogs);
        const grossMarginPercentage =
          trackedRevenue > 0
            ? roundCurrency((grossProfit / trackedRevenue) * 100)
            : 0;

        return {
          categoryId: cat.categoryId,
          categoryName: cat.categoryName,
          metalType: cat.metalType,
          trackedRevenue,
          untrackedRevenue,
          totalRevenue,
          cogs,
          grossProfit,
          grossMarginPercentage,
          itemsCount: cat.itemsCount,
        };
      },
    );

    return result.sort((a, b) => b.totalRevenue - a.totalRevenue);
  }

  /**
   * 3. Profitability Trends (daily or monthly)
   */
  async getProfitabilityTrends(
    startDate?: string,
    endDate?: string,
    groupBy: 'day' | 'month' = 'month',
  ): Promise<ProfitabilityTrendsDto> {
    const { start, end } = this.parseDateRange(startDate, endDate);

    const invoiceWhere: any = {
      status: 'ACTIVE',
      isCurrent: true,
    };
    const expenseWhere: any = {};
    const returnWhere: any = {
      status: 'ACTIVE',
    };

    if (start || end) {
      invoiceWhere.invoiceDate = {};
      expenseWhere.expenseDate = {};
      returnWhere.returnDate = {};
      if (start) {
        invoiceWhere.invoiceDate.gte = start;
        expenseWhere.expenseDate.gte = start;
        returnWhere.returnDate.gte = start;
      }
      if (end) {
        invoiceWhere.invoiceDate.lte = end;
        expenseWhere.expenseDate.lte = end;
        returnWhere.returnDate.lte = end;
      }
    }

    const [invoices, expenses, returns] = await Promise.all([
      this.prisma.salesInvoice.findMany({
        where: invoiceWhere,
        include: { items: true },
        orderBy: { invoiceDate: 'asc' },
      }),
      this.prisma.expense.findMany({
        where: expenseWhere,
        orderBy: { expenseDate: 'asc' },
      }),
      this.prisma.return?.findMany
        ? this.prisma.return.findMany({
            where: returnWhere,
            include: {
              items: {
                include: {
                  invoiceItem: true,
                },
              },
            },
            orderBy: { returnDate: 'asc' },
          })
        : Promise.resolve([]),
    ]);

    const getKey = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      if (groupBy === 'month') {
        return `${year}-${month}`;
      }
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const periodMap = new Map<
      string,
      {
        grossSales: number;
        trackedSales: number;
        untrackedSales: number;
        cogs: number;
        operatingExpenses: number;
      }
    >();

    // Process Invoices
    for (const inv of invoices) {
      const key = getKey(new Date(inv.invoiceDate));
      const existing = periodMap.get(key) || {
        grossSales: 0,
        trackedSales: 0,
        untrackedSales: 0,
        cogs: 0,
        operatingExpenses: 0,
      };

      existing.grossSales = roundCurrency(existing.grossSales + Number(inv.grossItemsAmount || 0));

      for (const item of inv.items) {
        const itemAmount = Number(item.totalItemAmount || 0);
        if (item.costOfGoodsSold !== null && item.costOfGoodsSold !== undefined) {
          existing.trackedSales = roundCurrency(existing.trackedSales + itemAmount);
          existing.cogs = roundCurrency(existing.cogs + Number(item.costOfGoodsSold));
        } else {
          existing.untrackedSales = roundCurrency(existing.untrackedSales + itemAmount);
        }
      }

      periodMap.set(key, existing);
    }

    // Process Expenses
    for (const exp of expenses) {
      const key = getKey(new Date(exp.expenseDate));
      const existing = periodMap.get(key) || {
        grossSales: 0,
        trackedSales: 0,
        untrackedSales: 0,
        cogs: 0,
        operatingExpenses: 0,
      };

      existing.operatingExpenses = roundCurrency(
        existing.operatingExpenses + Number(exp.amount),
      );
      periodMap.set(key, existing);
    }

    // Process Returns
    for (const ret of returns) {
      const key = getKey(new Date(ret.returnDate));
      const existing = periodMap.get(key) || {
        grossSales: 0,
        trackedSales: 0,
        untrackedSales: 0,
        cogs: 0,
        operatingExpenses: 0,
      };

      for (const item of ret.items) {
        const returnItemAmount = Number(item.returnAmount || 0);
        const invoiceItem = item.invoiceItem;
        if (invoiceItem && invoiceItem.costOfGoodsSold !== null && invoiceItem.costOfGoodsSold !== undefined) {
          const itemTotal = Number(invoiceItem.totalItemAmount || 0);
          const itemCogs = Number(invoiceItem.costOfGoodsSold);
          const cogsDeduct = itemTotal > 0 ? (returnItemAmount / itemTotal) * itemCogs : itemCogs;
          existing.trackedSales = roundCurrency(existing.trackedSales - returnItemAmount);
          existing.cogs = roundCurrency(existing.cogs - cogsDeduct);
        } else {
          existing.untrackedSales = roundCurrency(existing.untrackedSales - returnItemAmount);
        }
      }

      periodMap.set(key, existing);
    }

    // Sort periods chronologically
    const sortedKeys = Array.from(periodMap.keys()).sort();

    let totalTrackedSales = 0;
    let totalCogs = 0;
    let totalGrossProfit = 0;
    let totalOperatingExpenses = 0;
    let totalNetOperatingResult = 0;

    const trends: ProfitabilityTrendPointDto[] = sortedKeys.map((k) => {
      const p = periodMap.get(k)!;
      const trackedSales = Math.max(0, p.trackedSales);
      const untrackedSales = Math.max(0, p.untrackedSales);
      const cogs = Math.max(0, p.cogs);
      const grossProfit = roundCurrency(trackedSales - cogs);
      const netOperatingResult = roundCurrency(grossProfit - p.operatingExpenses);

      totalTrackedSales = roundCurrency(totalTrackedSales + trackedSales);
      totalCogs = roundCurrency(totalCogs + cogs);
      totalGrossProfit = roundCurrency(totalGrossProfit + grossProfit);
      totalOperatingExpenses = roundCurrency(totalOperatingExpenses + p.operatingExpenses);
      totalNetOperatingResult = roundCurrency(totalNetOperatingResult + netOperatingResult);

      return {
        period: k,
        grossSales: p.grossSales,
        trackedSales,
        untrackedSales,
        cogs,
        grossProfit,
        operatingExpenses: p.operatingExpenses,
        netOperatingResult,
      };
    });

    return {
      period: {
        startDate: startDate || null,
        endDate: endDate || null,
      },
      groupBy,
      trends,
      totalTrackedSales,
      totalCogs,
      totalGrossProfit,
      totalOperatingExpenses,
      totalNetOperatingResult,
    };
  }
}
