import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { generateCsv } from '../../common/utils/csv.util';
import {
  SalesAnalyticsSummaryDto,
  CategorySalesAnalyticsDto,
  CategoryAnalyticsItemDto,
  MetalPurityAnalyticsDto,
  DecliningCategoryDto,
  UnusualReturnCategoryDto,
  RevenueTrendsDto,
  RevenueTrendPointDto,
  PaymentMethodsAnalyticsDto,
  PaymentMethodItemDto,
  MonthlyPerformanceDto,
  MonthPerformanceDto,
  MonthlyCategoryShareDto,
  CustomerRetentionDto,
  LapsedCustomerOpportunityDto,
  MonthlyRetentionPointDto,
  BusinessActionCentreDto,
  ActionInsightDto,
  MeasurableTargetDto,
} from '@jewellery-erp/shared';
import {
  roundCurrency,
  roundWeight,
  roundPercentage,
  parseDateRange,
  formatDateKey,
  calculateMoMGrowth,
  calculateAverage,
} from './analytics.calculator';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 1. Overall Sales & Revenue Summary
   * Calculates gross sales, total discounts, taxable amount, tax breakdowns, net sales,
   * precious metal weights sold, active returns, and net revenue after returns.
   * Strict eligibility: Only status='ACTIVE' and isCurrent=true invoices are aggregated.
   */
  async getSummary(query?: {
    startDate?: string;
    endDate?: string;
  }): Promise<SalesAnalyticsSummaryDto> {
    const { start, end } = parseDateRange(query?.startDate, query?.endDate);

    const whereValid: any = {
      status: 'ACTIVE',
      isCurrent: true,
    };
    const whereInvalid: any = {
      status: { in: ['INVALID', 'INVALIDATED'] },
    };
    const whereReturns: any = {
      status: 'ACTIVE',
    };

    if (start || end) {
      whereValid.invoiceDate = {};
      whereInvalid.invoiceDate = {};
      whereReturns.returnDate = {};

      if (start) {
        whereValid.invoiceDate.gte = start;
        whereInvalid.invoiceDate.gte = start;
        whereReturns.returnDate.gte = start;
      }
      if (end) {
        whereValid.invoiceDate.lte = end;
        whereInvalid.invoiceDate.lte = end;
        whereReturns.returnDate.lte = end;
      }
    }

    const [validInvoices, invalidBillsCount, activeReturns] = await Promise.all([
      this.prisma.salesInvoice.findMany({
        where: whereValid,
        include: {
          items: true,
        },
      }),
      this.prisma.salesInvoice.count({ where: whereInvalid }),
      this.prisma.return.findMany({
        where: whereReturns,
        include: {
          items: true,
        },
      }),
    ]);

    let grossSalesRevenue = 0;
    let overallDiscount = 0;
    let totalDiscount = 0;
    let taxableAmount = 0;
    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;
    let totalTaxAmount = 0;
    let roundOff = 0;
    let netSalesRevenue = 0;
    let oldGoldDeduction = 0;

    let totalItemDiscount = 0;
    let totalItemsCount = 0;
    let totalNetWeightGrams = 0;
    let totalGrossWeightGrams = 0;
    let totalStoneWeightGrams = 0;

    for (const inv of validInvoices) {
      grossSalesRevenue += Number(inv.grossItemsAmount || 0);
      overallDiscount += Number(inv.overallDiscountAmount || 0);
      totalDiscount += Number(inv.totalDiscount || 0);
      taxableAmount += Number(inv.taxableAmount || 0);
      cgstAmount += Number(inv.cgstAmount || 0);
      sgstAmount += Number(inv.sgstAmount || 0);
      igstAmount += Number(inv.igstAmount || 0);
      totalTaxAmount += Number(inv.totalTaxAmount || 0);
      roundOff += Number(inv.roundOff || 0);
      netSalesRevenue += Number(inv.netAmount || 0);
      oldGoldDeduction += Number(inv.oldGoldDeduction || 0);

      totalItemsCount += inv.items.length;
      for (const item of inv.items) {
        totalItemDiscount += Number(item.discountAmount || 0);
        totalNetWeightGrams += Number(item.netWeight || 0);
        totalGrossWeightGrams += Number(item.grossWeight || 0);
        totalStoneWeightGrams += Number(item.stoneWeight || 0);
      }
    }

    let totalReturnsAmount = 0;
    let totalReturnedWeightGrams = 0;

    for (const ret of activeReturns) {
      totalReturnsAmount += Number(ret.returnAmount || 0);
      for (const item of ret.items) {
        totalReturnedWeightGrams += Number(item.returnWeight || 0);
      }
    }

    const netRevenueAfterReturns = roundCurrency(netSalesRevenue - totalReturnsAmount);

    return {
      period: {
        startDate: query?.startDate || null,
        endDate: query?.endDate || null,
      },
      grossSalesRevenue: roundCurrency(grossSalesRevenue),
      totalItemDiscount: roundCurrency(totalItemDiscount),
      overallDiscount: roundCurrency(overallDiscount),
      totalDiscount: roundCurrency(totalDiscount),
      taxableAmount: roundCurrency(taxableAmount),
      cgstAmount: roundCurrency(cgstAmount),
      sgstAmount: roundCurrency(sgstAmount),
      igstAmount: roundCurrency(igstAmount),
      totalTaxAmount: roundCurrency(totalTaxAmount),
      roundOff: roundCurrency(roundOff),
      netSalesRevenue: roundCurrency(netSalesRevenue),
      oldGoldDeduction: roundCurrency(oldGoldDeduction),
      totalValidBills: validInvoices.length,
      invalidBillsCount,
      totalItemsCount,
      totalNetWeightGrams: roundWeight(totalNetWeightGrams),
      totalGrossWeightGrams: roundWeight(totalGrossWeightGrams),
      totalStoneWeightGrams: roundWeight(totalStoneWeightGrams),
      totalReturnsAmount: roundCurrency(totalReturnsAmount),
      totalReturnsCount: activeReturns.length,
      totalReturnedWeightGrams: roundWeight(totalReturnedWeightGrams),
      netRevenueAfterReturns,
    };
  }

  /**
   * 2. Category-wise Sales Analytics
   * Reports item quantity, precious metal net weight, gross weight, stone weight,
   * and total revenue aggregated strictly from verified line item records.
   * Tracks returned items and amounts mapped back to their original item categories.
   */
  async getCategoriesAnalytics(query?: {
    startDate?: string;
    endDate?: string;
  }): Promise<CategorySalesAnalyticsDto> {
    const { start, end } = parseDateRange(query?.startDate, query?.endDate);

    const whereInvoices: any = {
      status: 'ACTIVE',
      isCurrent: true,
    };
    const whereReturns: any = {
      status: 'ACTIVE',
    };

    if (start || end) {
      whereInvoices.invoiceDate = {};
      whereReturns.returnDate = {};
      if (start) {
        whereInvoices.invoiceDate.gte = start;
        whereReturns.returnDate.gte = start;
      }
      if (end) {
        whereInvoices.invoiceDate.lte = end;
        whereReturns.returnDate.lte = end;
      }
    }

    const [invoices, activeReturns] = await Promise.all([
      this.prisma.salesInvoice.findMany({
        where: whereInvoices,
        include: {
          items: {
            include: {
              category: true,
            },
          },
        },
      }),
      this.prisma.return.findMany({
        where: whereReturns,
        include: {
          items: {
            include: {
              invoiceItem: true,
            },
          },
        },
      }),
    ]);

    const categoryMap = new Map<
      string,
      {
        categoryId?: string | null;
        categoryName: string;
        metalType: string;
        itemsCount: number;
        totalGrossWeight: number;
        totalNetWeight: number;
        totalStoneWeight: number;
        totalRevenue: number;
        returnedItemsCount: number;
        returnedAmount: number;
        returnedWeight: number;
      }
    >();

    let grandTotalRevenue = 0;
    let grandTotalItemsCount = 0;
    let grandTotalNetWeight = 0;
    let grandTotalGrossWeight = 0;

    for (const inv of invoices) {
      for (const item of inv.items) {
        const catKey = item.categoryId || item.categoryName || 'Uncategorized';
        let cat = categoryMap.get(catKey);

        if (!cat) {
          cat = {
            categoryId: item.categoryId || null,
            categoryName: item.categoryName || item.category?.name || 'Uncategorized',
            metalType: item.metalType || item.category?.metalType || 'GOLD',
            itemsCount: 0,
            totalGrossWeight: 0,
            totalNetWeight: 0,
            totalStoneWeight: 0,
            totalRevenue: 0,
            returnedItemsCount: 0,
            returnedAmount: 0,
            returnedWeight: 0,
          };
          categoryMap.set(catKey, cat);
        }

        const netWt = Number(item.netWeight || 0);
        const grossWt = Number(item.grossWeight || 0);
        const stoneWt = Number(item.stoneWeight || 0);
        const revenue = Number(item.totalItemAmount || 0);

        cat.itemsCount += 1;
        cat.totalNetWeight += netWt;
        cat.totalGrossWeight += grossWt;
        cat.totalStoneWeight += stoneWt;
        cat.totalRevenue += revenue;

        grandTotalItemsCount += 1;
        grandTotalNetWeight += netWt;
        grandTotalGrossWeight += grossWt;
        grandTotalRevenue += revenue;
      }
    }

    let grandTotalReturnsAmount = 0;

    for (const ret of activeReturns) {
      for (const retItem of ret.items) {
        const invItem = retItem.invoiceItem;
        if (!invItem) continue;

        const catKey = invItem.categoryId || invItem.categoryName || 'Uncategorized';
        let cat = categoryMap.get(catKey);

        if (!cat) {
          cat = {
            categoryId: invItem.categoryId || null,
            categoryName: invItem.categoryName || 'Uncategorized',
            metalType: invItem.metalType || 'GOLD',
            itemsCount: 0,
            totalGrossWeight: 0,
            totalNetWeight: 0,
            totalStoneWeight: 0,
            totalRevenue: 0,
            returnedItemsCount: 0,
            returnedAmount: 0,
            returnedWeight: 0,
          };
          categoryMap.set(catKey, cat);
        }

        const retAmt = Number(retItem.returnAmount || 0);
        const retWt = Number(retItem.returnWeight || 0);

        cat.returnedItemsCount += 1;
        cat.returnedAmount += retAmt;
        cat.returnedWeight += retWt;

        grandTotalReturnsAmount += retAmt;
      }
    }

    const categories: CategoryAnalyticsItemDto[] = Array.from(categoryMap.values())
      .map((cat) => {
        const totalRevenue = roundCurrency(cat.totalRevenue);
        const returnedAmount = roundCurrency(cat.returnedAmount);
        const netRevenue = roundCurrency(totalRevenue - returnedAmount);
        const revenuePercentage =
          grandTotalRevenue > 0
            ? roundPercentage((totalRevenue / grandTotalRevenue) * 100)
            : 0;

        return {
          categoryId: cat.categoryId,
          categoryName: cat.categoryName,
          metalType: cat.metalType,
          itemsCount: cat.itemsCount,
          totalGrossWeight: roundWeight(cat.totalGrossWeight),
          totalNetWeight: roundWeight(cat.totalNetWeight),
          totalStoneWeight: roundWeight(cat.totalStoneWeight),
          totalRevenue,
          revenuePercentage,
          returnedItemsCount: cat.returnedItemsCount,
          returnedAmount,
          returnedWeight: roundWeight(cat.returnedWeight),
          netRevenue,
        };
      })
      .sort((a, b) => b.totalRevenue - a.totalRevenue);

    // Category Intelligence: Best sellers
    const bestSellingByRevenue =
      categories.length > 0
        ? { categoryName: categories[0].categoryName, revenue: categories[0].totalRevenue }
        : null;

    const sortedByWeight = [...categories].sort((a, b) => b.totalNetWeight - a.totalNetWeight);
    const bestSellingByWeight =
      sortedByWeight.length > 0
        ? { categoryName: sortedByWeight[0].categoryName, netWeight: sortedByWeight[0].totalNetWeight }
        : null;

    const sortedByQty = [...categories].sort((a, b) => b.itemsCount - a.itemsCount);
    const bestSellingByQuantity =
      sortedByQty.length > 0
        ? { categoryName: sortedByQty[0].categoryName, itemsCount: sortedByQty[0].itemsCount }
        : null;

    // Metal & Purity breakdown
    const metalMap = new Map<
      string,
      {
        metalType: string;
        purity: string;
        itemsCount: number;
        netWeightGrams: number;
        grossWeightGrams: number;
        revenue: number;
      }
    >();

    for (const inv of invoices) {
      for (const item of inv.items) {
        const metalType = item.metalType || 'GOLD';
        const purity = item.purity || 'Standard';
        const key = `${metalType}::${purity}`;
        let m = metalMap.get(key);
        if (!m) {
          m = {
            metalType,
            purity,
            itemsCount: 0,
            netWeightGrams: 0,
            grossWeightGrams: 0,
            revenue: 0,
          };
          metalMap.set(key, m);
        }
        m.itemsCount += 1;
        m.netWeightGrams += Number(item.netWeight || 0);
        m.grossWeightGrams += Number(item.grossWeight || 0);
        m.revenue += Number(item.totalItemAmount || 0);
      }
    }

    const metalBreakdown: MetalPurityAnalyticsDto[] = Array.from(metalMap.values())
      .map((m) => ({
        metalType: m.metalType,
        purity: m.purity,
        itemsCount: m.itemsCount,
        netWeightGrams: roundWeight(m.netWeightGrams),
        grossWeightGrams: roundWeight(m.grossWeightGrams),
        revenue: roundCurrency(m.revenue),
        revenuePercentage:
          grandTotalRevenue > 0
            ? roundPercentage((m.revenue / grandTotalRevenue) * 100)
            : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);

    // Unusual return rates (>5% of category revenue returned with >0 return amount)
    const unusualReturnCategories: UnusualReturnCategoryDto[] = categories
      .filter((c) => c.returnedAmount > 0 && c.totalRevenue > 0 && c.returnedAmount / c.totalRevenue >= 0.05)
      .map((c) => ({
        categoryName: c.categoryName,
        revenue: c.totalRevenue,
        returnedAmount: c.returnedAmount,
        returnRatePercentage: roundPercentage((c.returnedAmount / c.totalRevenue) * 100),
        itemsReturnedCount: c.returnedItemsCount,
      }));

    // Declining categories (first half of range vs second half)
    const midPoint =
      start && end
        ? new Date((start.getTime() + end.getTime()) / 2)
        : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const catPeriod1 = new Map<string, number>();
    const catPeriod2 = new Map<string, number>();

    for (const inv of invoices) {
      const isP2 = inv.invoiceDate >= midPoint;
      for (const item of inv.items) {
        const catName = item.categoryName || item.category?.name || 'Uncategorized';
        const rev = Number(item.totalItemAmount || 0);
        if (isP2) {
          catPeriod2.set(catName, (catPeriod2.get(catName) || 0) + rev);
        } else {
          catPeriod1.set(catName, (catPeriod1.get(catName) || 0) + rev);
        }
      }
    }

    const decliningCategories: DecliningCategoryDto[] = [];
    for (const [catName, p1Rev] of catPeriod1.entries()) {
      const p2Rev = catPeriod2.get(catName) || 0;
      if (p1Rev > 0 && p2Rev < p1Rev) {
        const change = roundPercentage(((p2Rev - p1Rev) / p1Rev) * 100);
        decliningCategories.push({
          categoryName: catName,
          previousRevenue: roundCurrency(p1Rev),
          currentRevenue: roundCurrency(p2Rev),
          changePercentage: change,
          reason: `Sales contracted by ${Math.abs(change)}% compared to the prior comparison period`,
        });
      }
    }

    return {
      period: {
        startDate: query?.startDate || null,
        endDate: query?.endDate || null,
      },
      categories,
      totalCategoriesCount: categories.length,
      totalItemsCount: grandTotalItemsCount,
      totalNetWeightGrams: roundWeight(grandTotalNetWeight),
      totalGrossWeightGrams: roundWeight(grandTotalGrossWeight),
      totalRevenue: roundCurrency(grandTotalRevenue),
      totalReturnsAmount: roundCurrency(grandTotalReturnsAmount),
      netRevenueAfterReturns: roundCurrency(grandTotalRevenue - grandTotalReturnsAmount),
      bestSellingByRevenue,
      bestSellingByWeight,
      bestSellingByQuantity,
      metalBreakdown,
      decliningCategories,
      unusualReturnCategories,
    };
  }

  /**
   * 3. Date-wise and Month-wise Sales Revenue Trends
   * Aggregates live sales and active returns into chronological buckets (day or month).
   */
  async getRevenueTrends(query?: {
    startDate?: string;
    endDate?: string;
    groupBy?: 'day' | 'month';
  }): Promise<RevenueTrendsDto> {
    const groupBy = query?.groupBy === 'month' ? 'month' : 'day';
    const { start, end } = parseDateRange(query?.startDate, query?.endDate);

    const whereInvoices: any = {
      status: 'ACTIVE',
      isCurrent: true,
    };
    const whereReturns: any = {
      status: 'ACTIVE',
    };

    if (start || end) {
      whereInvoices.invoiceDate = {};
      whereReturns.returnDate = {};
      if (start) {
        whereInvoices.invoiceDate.gte = start;
        whereReturns.returnDate.gte = start;
      }
      if (end) {
        whereInvoices.invoiceDate.lte = end;
        whereReturns.returnDate.lte = end;
      }
    }

    const [invoices, activeReturns] = await Promise.all([
      this.prisma.salesInvoice.findMany({
        where: whereInvoices,
        include: {
          items: true,
        },
        orderBy: { invoiceDate: 'asc' },
      }),
      this.prisma.return.findMany({
        where: whereReturns,
        orderBy: { returnDate: 'asc' },
      }),
    ]);

    const trendMap = new Map<
      string,
      {
        billsCount: number;
        itemsCount: number;
        grossSales: number;
        discounts: number;
        taxableAmount: number;
        taxAmount: number;
        netSales: number;
        returnsAmount: number;
        netWeightGrams: number;
      }
    >();

    const getBucket = (key: string) => {
      let bucket = trendMap.get(key);
      if (!bucket) {
        bucket = {
          billsCount: 0,
          itemsCount: 0,
          grossSales: 0,
          discounts: 0,
          taxableAmount: 0,
          taxAmount: 0,
          netSales: 0,
          returnsAmount: 0,
          netWeightGrams: 0,
        };
        trendMap.set(key, bucket);
      }
      return bucket;
    };

    for (const inv of invoices) {
      const key = formatDateKey(new Date(inv.invoiceDate), groupBy);
      const b = getBucket(key);

      b.billsCount += 1;
      b.itemsCount += inv.items.length;
      b.grossSales += Number(inv.grossItemsAmount || 0);
      b.discounts += Number(inv.totalDiscount || 0);
      b.taxableAmount += Number(inv.taxableAmount || 0);
      b.taxAmount += Number(inv.totalTaxAmount || 0);
      b.netSales += Number(inv.netAmount || 0);

      for (const item of inv.items) {
        b.netWeightGrams += Number(item.netWeight || 0);
      }
    }

    for (const ret of activeReturns) {
      const key = formatDateKey(new Date(ret.returnDate), groupBy);
      const b = getBucket(key);
      b.returnsAmount += Number(ret.returnAmount || 0);
    }

    const sortedKeys = Array.from(trendMap.keys()).sort();

    let grandTotalNetSales = 0;
    let grandTotalReturns = 0;

    const trends: RevenueTrendPointDto[] = sortedKeys.map((key) => {
      const b = trendMap.get(key)!;
      const netSales = roundCurrency(b.netSales);
      const returnsAmount = roundCurrency(b.returnsAmount);
      const netRevenueAfterReturns = roundCurrency(netSales - returnsAmount);

      grandTotalNetSales += netSales;
      grandTotalReturns += returnsAmount;

      return {
        date: key,
        billsCount: b.billsCount,
        itemsCount: b.itemsCount,
        grossSales: roundCurrency(b.grossSales),
        discounts: roundCurrency(b.discounts),
        taxableAmount: roundCurrency(b.taxableAmount),
        taxAmount: roundCurrency(b.taxAmount),
        netSales,
        returnsAmount,
        netRevenueAfterReturns,
        netWeightGrams: roundWeight(b.netWeightGrams),
      };
    });

    return {
      period: {
        startDate: query?.startDate || null,
        endDate: query?.endDate || null,
      },
      groupBy,
      trends,
      totalNetSales: roundCurrency(grandTotalNetSales),
      totalReturns: roundCurrency(grandTotalReturns),
      netRevenueAfterReturns: roundCurrency(grandTotalNetSales - grandTotalReturns),
    };
  }

  /**
   * 4. Payment-Method Breakdown & Customer Credit Analytics
   * Groups monetary receipts strictly by verified paymentMode.
   * Subtracts monetary refunds from the corresponding payment mode without double counting.
   * Reports customer credit (unpaid invoice balance and store credit returns) in a dedicated summary.
   */
  async getPaymentMethods(query?: {
    startDate?: string;
    endDate?: string;
  }): Promise<PaymentMethodsAnalyticsDto> {
    const { start, end } = parseDateRange(query?.startDate, query?.endDate);

    const whereReceipts: any = {
      invoice: {
        status: 'ACTIVE',
        isCurrent: true,
      },
    };
    const whereRefunds: any = {
      return: {
        status: 'ACTIVE',
      },
    };
    const whereCreditInvoices: any = {
      status: 'ACTIVE',
      isCurrent: true,
      balanceAmount: { gt: 0 },
    };
    const whereStoreCreditReturns: any = {
      status: 'ACTIVE',
      settlementStatus: 'CREDITED',
    };

    if (start || end) {
      whereReceipts.date = {};
      whereRefunds.refundDate = {};
      whereCreditInvoices.invoiceDate = {};
      whereStoreCreditReturns.returnDate = {};

      if (start) {
        whereReceipts.date.gte = start;
        whereRefunds.refundDate.gte = start;
        whereCreditInvoices.invoiceDate.gte = start;
        whereStoreCreditReturns.returnDate.gte = start;
      }
      if (end) {
        whereReceipts.date.lte = end;
        whereRefunds.refundDate.lte = end;
        whereCreditInvoices.invoiceDate.lte = end;
        whereStoreCreditReturns.returnDate.lte = end;
      }
    }

    const [receipts, refunds, creditInvoices, storeCreditReturns] = await Promise.all([
      this.prisma.paymentReceipt.findMany({ where: whereReceipts }),
      this.prisma.refund.findMany({ where: whereRefunds }),
      this.prisma.salesInvoice.findMany({
        where: whereCreditInvoices,
        select: { balanceAmount: true },
      }),
      this.prisma.return.findMany({
        where: whereStoreCreditReturns,
        select: { returnAmount: true },
      }),
    ]);

    const modeMap = new Map<
      string,
      {
        grossAmount: number;
        refundedAmount: number;
        transactionsCount: number;
      }
    >();

    const getMode = (mode: string) => {
      let entry = modeMap.get(mode);
      if (!entry) {
        entry = {
          grossAmount: 0,
          refundedAmount: 0,
          transactionsCount: 0,
        };
        modeMap.set(mode, entry);
      }
      return entry;
    };

    // Initialize all standard modes
    ['CASH', 'UPI', 'CARD', 'BANK_TRANSFER', 'CHEQUE'].forEach((m) => getMode(m));

    for (const r of receipts) {
      const m = getMode(r.paymentMode || 'CASH');
      m.grossAmount += Number(r.amount || 0);
      m.transactionsCount += 1;
    }

    for (const ref of refunds) {
      const m = getMode(ref.paymentMethod || 'CASH');
      m.refundedAmount += Number(ref.amount || 0);
    }

    let totalCollected = 0;
    let totalRefunded = 0;

    for (const entry of modeMap.values()) {
      totalCollected += entry.grossAmount;
      totalRefunded += entry.refundedAmount;
    }

    const netCollected = roundCurrency(totalCollected - totalRefunded);

    const methods: PaymentMethodItemDto[] = Array.from(modeMap.entries()).map(
      ([method, data]) => {
        const gross = roundCurrency(data.grossAmount);
        const refunded = roundCurrency(data.refundedAmount);
        const net = roundCurrency(gross - refunded);
        const percentage =
          netCollected > 0 ? roundPercentage((Math.max(0, net) / netCollected) * 100) : 0;

        return {
          method,
          grossAmount: gross,
          refundedAmount: refunded,
          netAmount: net,
          transactionsCount: data.transactionsCount,
          percentageOfTotal: percentage,
        };
      },
    );

    const unpaidInvoiceBalance = creditInvoices.reduce(
      (sum, inv) => sum + Number(inv.balanceAmount || 0),
      0,
    );
    const storeCreditSettledFromReturns = storeCreditReturns.reduce(
      (sum, ret) => sum + Number(ret.returnAmount || 0),
      0,
    );

    return {
      period: {
        startDate: query?.startDate || null,
        endDate: query?.endDate || null,
      },
      methods,
      totalCollected: roundCurrency(totalCollected),
      totalRefunded: roundCurrency(totalRefunded),
      netCollected,
      creditSummary: {
        unpaidInvoiceBalance: roundCurrency(unpaidInvoiceBalance),
        unpaidInvoicesCount: creditInvoices.length,
        storeCreditSettledFromReturns: roundCurrency(storeCreditSettledFromReturns),
        storeCreditReturnsCount: storeCreditReturns.length,
      },
    };
  }

  /**
   * 5. Monthly Business Performance Analytics
   * Calculates monthly sales revenue, MoM growth, bill counts, ABV, average net metal weight,
   * unique purchasing customers, new vs repeat customers, return amounts and return rate.
   */
  async getMonthlyPerformance(query?: {
    startDate?: string;
    endDate?: string;
  }): Promise<MonthlyPerformanceDto> {
    const { start, end } = parseDateRange(query?.startDate, query?.endDate);

    const whereInvoices: any = {
      status: 'ACTIVE',
      isCurrent: true,
    };
    const whereReturns: any = {
      status: 'ACTIVE',
    };

    if (start || end) {
      whereInvoices.invoiceDate = {};
      whereReturns.returnDate = {};
      if (start) {
        whereInvoices.invoiceDate.gte = start;
        whereReturns.returnDate.gte = start;
      }
      if (end) {
        whereInvoices.invoiceDate.lte = end;
        whereReturns.returnDate.lte = end;
      }
    }

    const [invoices, returns] = await Promise.all([
      this.prisma.salesInvoice.findMany({
        where: whereInvoices,
        include: {
          items: true,
        },
        orderBy: { invoiceDate: 'asc' },
      }),
      this.prisma.return.findMany({
        where: whereReturns,
        orderBy: { returnDate: 'asc' },
      }),
    ]);

    // Track first purchase date for all customers across store history (eligible invoices only)
    const firstPurchaseMap = new Map<string, string>();
    try {
      if (typeof (this.prisma.salesInvoice as any).groupBy === 'function') {
        const firstPurchases = await (this.prisma.salesInvoice as any).groupBy({
          by: ['customerId'],
          where: {
            status: 'ACTIVE',
            isCurrent: true,
            customerId: { not: null },
          },
          _min: {
            invoiceDate: true,
          },
        });
        for (const fp of firstPurchases) {
          if (fp.customerId && fp._min?.invoiceDate) {
            firstPurchaseMap.set(fp.customerId, formatDateKey(fp._min.invoiceDate, 'month'));
          }
        }
      }
    } catch {
      // Fallback: derive first purchase from returned invoices if groupBy not mocked
      for (const inv of invoices) {
        if (inv.customerId && !firstPurchaseMap.has(inv.customerId)) {
          firstPurchaseMap.set(inv.customerId, formatDateKey(inv.invoiceDate, 'month'));
        }
      }
    }

    // Monthly data aggregation
    const monthMap = new Map<
      string,
      {
        month: string;
        grossSales: number;
        netSales: number;
        billsCount: number;
        totalNetWeightGrams: number;
        customerIds: Set<string>;
        returnsAmount: number;
        categoryMap: Map<string, { revenue: number; netWeight: number; count: number }>;
      }
    >();

    const getMonthBucket = (mKey: string) => {
      let b = monthMap.get(mKey);
      if (!b) {
        b = {
          month: mKey,
          grossSales: 0,
          netSales: 0,
          billsCount: 0,
          totalNetWeightGrams: 0,
          customerIds: new Set<string>(),
          returnsAmount: 0,
          categoryMap: new Map(),
        };
        monthMap.set(mKey, b);
      }
      return b;
    };

    for (const inv of invoices) {
      const mKey = formatDateKey(inv.invoiceDate, 'month');
      const bucket = getMonthBucket(mKey);

      bucket.grossSales += Number(inv.grossItemsAmount || 0);
      bucket.netSales += Number(inv.netAmount || 0);
      bucket.billsCount += 1;
      if (inv.customerId) {
        bucket.customerIds.add(inv.customerId);
      }

      for (const item of inv.items) {
        const netWt = Number(item.netWeight || 0);
        const rev = Number(item.totalItemAmount || 0);
        bucket.totalNetWeightGrams += netWt;

        const catName = item.categoryName || 'Uncategorized';
        let cat = bucket.categoryMap.get(catName);
        if (!cat) {
          cat = { revenue: 0, netWeight: 0, count: 0 };
          bucket.categoryMap.set(catName, cat);
        }
        cat.revenue += rev;
        cat.netWeight += netWt;
        cat.count += 1;
      }
    }

    for (const ret of returns) {
      const mKey = formatDateKey(ret.returnDate, 'month');
      const bucket = getMonthBucket(mKey);
      bucket.returnsAmount += Number(ret.returnAmount || 0);
    }

    const sortedMonthKeys = Array.from(monthMap.keys()).sort();
    const months: MonthPerformanceDto[] = [];

    for (let i = 0; i < sortedMonthKeys.length; i++) {
      const mKey = sortedMonthKeys[i];
      const b = monthMap.get(mKey)!;

      const grossSales = roundCurrency(b.grossSales);
      const netSales = roundCurrency(b.netSales);
      const billsCount = b.billsCount;
      const averageBillValue = billsCount > 0 ? roundCurrency(netSales / billsCount) : 0;
      const totalNetWeightGrams = roundWeight(b.totalNetWeightGrams);
      const averageNetWeightPerBill = billsCount > 0 ? roundWeight(totalNetWeightGrams / billsCount) : 0;

      const uniqueCustomersCount = b.customerIds.size;
      let newCustomersCount = 0;
      let repeatCustomersCount = 0;

      for (const cid of b.customerIds) {
        const firstM = firstPurchaseMap.get(cid);
        if (firstM === mKey) {
          newCustomersCount += 1;
        } else {
          repeatCustomersCount += 1;
        }
      }

      const returnsAmount = roundCurrency(b.returnsAmount);
      const returnRatePercentage =
        grossSales > 0 ? roundPercentage((returnsAmount / grossSales) * 100) : 0;

      const prevNetSales = i > 0 ? months[i - 1].netSales : 0;
      const momGrowthPercentage = i > 0 ? calculateMoMGrowth(netSales, prevNetSales) : null;

      const topCategories: MonthlyCategoryShareDto[] = Array.from(b.categoryMap.entries())
        .map(([name, data]) => ({
          categoryName: name,
          revenue: roundCurrency(data.revenue),
          netWeightGrams: roundWeight(data.netWeight),
          itemsCount: data.count,
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      months.push({
        month: mKey,
        grossSales,
        netSales,
        momGrowthPercentage,
        billsCount,
        averageBillValue,
        totalNetWeightGrams,
        averageNetWeightPerBill,
        uniqueCustomersCount,
        newCustomersCount,
        repeatCustomersCount,
        returnsAmount,
        returnRatePercentage,
        topCategories,
      });
    }

    let highestRevenueMonth: { month: string; netSales: number } | null = null;
    let lowestRevenueMonth: { month: string; netSales: number } | null = null;

    if (months.length > 0) {
      const sortedByRev = [...months].sort((a, b) => b.netSales - a.netSales);
      highestRevenueMonth = {
        month: sortedByRev[0].month,
        netSales: sortedByRev[0].netSales,
      };
      lowestRevenueMonth = {
        month: sortedByRev[sortedByRev.length - 1].month,
        netSales: sortedByRev[sortedByRev.length - 1].netSales,
      };
    }

    const totalRevenueSum = months.reduce((sum, m) => sum + m.netSales, 0);
    const averageMonthlyRevenue =
      months.length > 0 ? roundCurrency(totalRevenueSum / months.length) : 0;

    let overallMoMGrowth: number | null = null;
    if (months.length >= 2) {
      const first = months[0].netSales;
      const last = months[months.length - 1].netSales;
      overallMoMGrowth = calculateMoMGrowth(last, first);
    }

    return {
      period: {
        startDate: query?.startDate || null,
        endDate: query?.endDate || null,
      },
      months,
      highestRevenueMonth,
      lowestRevenueMonth,
      averageMonthlyRevenue,
      overallMoMGrowth,
    };
  }

  /**
   * 6. Customer Retention Analytics
   * Calculates repeat purchase rate, purchase frequency, average interval between orders,
   * customer historical sales value, potential lapsed follow-up opportunities, and declining customers.
   * Privacy-safe: Only customer IDs and sanitized names are exposed; no phone numbers or addresses.
   */
  async getCustomerRetention(query?: {
    startDate?: string;
    endDate?: string;
    inactivityThresholdDays?: number;
  }): Promise<CustomerRetentionDto> {
    const thresholdDays = Number(query?.inactivityThresholdDays || 60);

    const invoices = await this.prisma.salesInvoice.findMany({
      where: {
        status: 'ACTIVE',
        isCurrent: true,
        customerId: { not: null },
      },
      select: {
        id: true,
        invoiceNumber: true,
        invoiceDate: true,
        netAmount: true,
        customerId: true,
        customer: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { invoiceDate: 'asc' },
    });

    let totalCustomersCount = 0;
    try {
      if (typeof this.prisma.customer?.count === 'function') {
        totalCustomersCount = await this.prisma.customer.count({ where: { isActive: true } });
      }
    } catch {
      totalCustomersCount = 0;
    }

    // Group invoices by customer
    const customerMap = new Map<
      string,
      {
        customerId: string;
        customerName: string;
        purchases: { date: Date; amount: number }[];
      }
    >();

    for (const inv of invoices) {
      if (!inv.customerId) continue;
      let c = customerMap.get(inv.customerId);
      if (!c) {
        c = {
          customerId: inv.customerId,
          customerName: inv.customer?.name || 'Valued Customer',
          purchases: [],
        };
        customerMap.set(inv.customerId, c);
      }
      c.purchases.push({
        date: inv.invoiceDate,
        amount: Number(inv.netAmount || 0),
      });
    }

    if (totalCustomersCount < customerMap.size) {
      totalCustomersCount = customerMap.size;
    }

    const purchasingCustomersCount = customerMap.size;
    const now = new Date();

    const allIntervals: number[] = [];
    const potentialLapsed: LapsedCustomerOpportunityDto[] = [];
    let repeatCustomersCount = 0;
    let decliningCustomersCount = 0;

    for (const c of customerMap.values()) {
      const purchasesCount = c.purchases.length;
      const lifetimeSalesValue = roundCurrency(c.purchases.reduce((s, p) => s + p.amount, 0));
      const averageOrderValue = purchasesCount > 0 ? roundCurrency(lifetimeSalesValue / purchasesCount) : 0;
      const lastPurchase = c.purchases[purchasesCount - 1];
      const daysSinceLastPurchase = Math.floor(
        (now.getTime() - lastPurchase.date.getTime()) / (1000 * 60 * 60 * 24),
      );

      const customerIntervals: number[] = [];
      if (purchasesCount >= 2) {
        repeatCustomersCount += 1;
        for (let i = 1; i < purchasesCount; i++) {
          const diffDays = Math.floor(
            (c.purchases[i].date.getTime() - c.purchases[i - 1].date.getTime()) / (1000 * 60 * 60 * 24),
          );
          if (diffDays >= 0) {
            customerIntervals.push(diffDays);
            allIntervals.push(diffDays);
          }
        }
      }

      const custAvgInterval = customerIntervals.length > 0 ? calculateAverage(customerIntervals) : null;

      // Identify potential lapsed opportunities (>= thresholdDays)
      if (daysSinceLastPurchase >= thresholdDays) {
        potentialLapsed.push({
          customerId: c.customerId,
          customerName: c.customerName,
          lastPurchaseDate: lastPurchase.date.toISOString(),
          daysSinceLastPurchase,
          totalPurchasesCount: purchasesCount,
          lifetimeSalesValue,
          averageOrderValue,
          suggestedFollowUpReason: `Inactive for ${daysSinceLastPurchase} days (exceeds ${thresholdDays}d threshold). Historical sales value: ₹${lifetimeSalesValue} across ${purchasesCount} order(s).`,
        });
      }

      // Check if spending or visit frequency is declining
      if (custAvgInterval !== null && daysSinceLastPurchase > custAvgInterval * 1.5) {
        decliningCustomersCount += 1;
      }
    }

    // Sort lapsed opportunities by lifetime sales value descending (highest historical value accounts first)
    potentialLapsed.sort((a, b) => b.lifetimeSalesValue - a.lifetimeSalesValue);

    const repeatPurchaseRate =
      purchasingCustomersCount > 0
        ? roundPercentage((repeatCustomersCount / purchasingCustomersCount) * 100)
        : 0;

    const purchaseFrequency =
      purchasingCustomersCount > 0
        ? roundPercentage(invoices.length / purchasingCustomersCount)
        : 0;

    const averagePurchaseIntervalDays =
      allIntervals.length > 0 ? Math.round(calculateAverage(allIntervals)) : null;

    // Monthly retention points
    const monthCustMap = new Map<string, Set<string>>();
    const firstPurchaseMap = new Map<string, string>();

    for (const inv of invoices) {
      if (!inv.customerId) continue;
      const mKey = formatDateKey(inv.invoiceDate, 'month');
      let s = monthCustMap.get(mKey);
      if (!s) {
        s = new Set();
        monthCustMap.set(mKey, s);
      }
      s.add(inv.customerId);

      if (!firstPurchaseMap.has(inv.customerId)) {
        firstPurchaseMap.set(inv.customerId, mKey);
      }
    }

    const monthlyRetention: MonthlyRetentionPointDto[] = Array.from(monthCustMap.entries())
      .map(([mKey, custIds]) => {
        let newC = 0;
        let repeatC = 0;
        for (const cid of custIds) {
          if (firstPurchaseMap.get(cid) === mKey) {
            newC += 1;
          } else {
            repeatC += 1;
          }
        }
        return {
          month: mKey,
          uniquePurchasingCustomers: custIds.size,
          newCustomers: newC,
          repeatCustomers: repeatC,
        };
      })
      .sort((a, b) => a.month.localeCompare(b.month));

    return {
      period: {
        startDate: query?.startDate || null,
        endDate: query?.endDate || null,
      },
      inactivityThresholdDays: thresholdDays,
      totalCustomersCount,
      purchasingCustomersCount,
      repeatCustomersCount,
      repeatPurchaseRate,
      purchaseFrequency,
      averagePurchaseIntervalDays,
      monthlyRetention,
      potentialLapsedOpportunities: potentialLapsed.slice(0, 50),
      decliningCustomersCount,
    };
  }

  /**
   * 7. Business Action Centre
   * Delivers evidence-backed operational insights, identified opportunities, and realistic targets.
   * Safeguards: Revenue is never labelled as profit; inventory & profit limitations are explicitly stated.
   */
  async getBusinessActionCentre(query?: {
    startDate?: string;
    endDate?: string;
  }): Promise<BusinessActionCentreDto> {
    const [summary, catAnalytics, monthly, retention] = await Promise.all([
      this.getSummary(query),
      this.getCategoriesAnalytics(query),
      this.getMonthlyPerformance(query),
      this.getCustomerRetention(query),
    ]);

    const insights: ActionInsightDto[] = [];
    const suggestedTargets: MeasurableTargetDto[] = [];

    // 1. Category / Metal Performance Insight
    if (catAnalytics.bestSellingByRevenue) {
      const best = catAnalytics.bestSellingByRevenue;
      const bestCat = catAnalytics.categories.find((c) => c.categoryName === best.categoryName);
      const share = bestCat?.revenuePercentage || 0;
      insights.push({
        id: 'INS-CAT-LEADER',
        type: 'CATEGORY',
        title: `${best.categoryName} Leads Store Revenue`,
        description: `${best.categoryName} contributed ₹${best.revenue.toLocaleString('en-IN')} (${share}% of total catalog sales).`,
        comparisonPeriod: 'Selected Date Window',
        supportingMetric: `₹${best.revenue.toLocaleString('en-IN')} gross sales across ${bestCat?.itemsCount || 0} items (${bestCat?.totalNetWeight || 0}g net weight)`,
        suggestedAction: `Ensure continuous stock coverage for top-selling ${best.categoryName} pieces, and prioritize BIS hallmark verification on fast-moving designs.`,
        isRecommendation: false,
      });
    }

    // 2. Customer Retention & Reactivation Insight
    const lapsedCount = retention.potentialLapsedOpportunities.length;
    if (lapsedCount > 0) {
      const topLapsedSum = retention.potentialLapsedOpportunities
        .slice(0, 10)
        .reduce((s, o) => s + o.lifetimeSalesValue, 0);

      insights.push({
        id: 'INS-RET-REACTIVATE',
        type: 'RETENTION',
        title: `${lapsedCount} High-Value Customers Due for Follow-up`,
        description: `Identified ${lapsedCount} customer(s) inactive for >${retention.inactivityThresholdDays} days. Top 10 inactive accounts represent ₹${topLapsedSum.toLocaleString('en-IN')} in historical sales.`,
        comparisonPeriod: `Inactivity threshold: ${retention.inactivityThresholdDays}+ days`,
        supportingMetric: `${retention.repeatPurchaseRate}% repeat purchase rate across ${retention.purchasingCustomersCount} purchasing accounts`,
        suggestedAction: `Reach out via relationship staff with festive previews or complimentary jewellery cleaning to re-engage valuable clientele.`,
        isRecommendation: true,
      });

      suggestedTargets.push({
        metric: 'Customer Reactivation',
        currentValue: `${lapsedCount} lapsed accounts`,
        targetValue: `Re-engage at least ${Math.max(1, Math.round(lapsedCount * 0.15))} accounts next month`,
        rationale: 'Reactivating lapsed buyers produces significantly higher conversion compared to cold customer acquisition in fine jewellery.',
      });
    }

    // 3. Return Rate & Quality Alert Insight
    const returnRate =
      summary.grossSalesRevenue > 0
        ? roundPercentage((summary.totalReturnsAmount / summary.grossSalesRevenue) * 100)
        : 0;

    if (summary.totalReturnsAmount > 0) {
      insights.push({
        id: 'INS-ALERT-RETURNS',
        type: 'ALERT',
        title: `Return Rate Standing at ${returnRate}%`,
        description: `Active returns total ₹${summary.totalReturnsAmount.toLocaleString('en-IN')} across ${summary.totalReturnsCount} return memos (${summary.totalReturnedWeightGrams}g returned metal weight).`,
        comparisonPeriod: 'Active Date Window',
        supportingMetric: `₹${summary.totalReturnsAmount.toLocaleString('en-IN')} returns against ₹${summary.grossSalesRevenue.toLocaleString('en-IN')} gross sales`,
        suggestedAction: `Review primary return reasons (e.g. ring sizing, design exchange) at counter to reduce unnecessary exchanges.`,
        isRecommendation: true,
      });

      suggestedTargets.push({
        metric: 'Return Rate Ceiling',
        currentValue: `${returnRate}% of gross sales`,
        targetValue: `< 3.0% of gross sales`,
        rationale: 'Tightening pre-delivery sizing verification prevents costly return processing and preserves net revenue.',
      });
    }

    // 4. Sales Revenue & Average Bill Value Target
    const currentABV =
      summary.totalValidBills > 0
        ? roundCurrency(summary.netSalesRevenue / summary.totalValidBills)
        : 0;

    if (summary.totalValidBills > 0) {
      const targetABV = roundCurrency(currentABV * 1.05);
      suggestedTargets.push({
        metric: 'Average Bill Value (ABV)',
        currentValue: `₹${currentABV.toLocaleString('en-IN')}`,
        targetValue: `₹${targetABV.toLocaleString('en-IN')} (+5%)`,
        rationale: 'Promoting complementary silver articles or lightweight gold charms alongside bridal jewellery boosts cart size.',
      });
    }

    // 5. Monthly Revenue Momentum Insight
    if (monthly.months.length >= 2) {
      const lastMonth = monthly.months[monthly.months.length - 1];
      const prevMonth = monthly.months[monthly.months.length - 2];
      const growth = lastMonth.momGrowthPercentage;
      const growthLabel = growth !== null ? `${growth > 0 ? '+' : ''}${growth}%` : 'N/A';

      insights.push({
        id: 'INS-PERF-MOM',
        type: 'PERFORMANCE',
        title: `Monthly Revenue Momentum (${growthLabel} MoM)`,
        description: `${lastMonth.month} recorded ₹${lastMonth.netSales.toLocaleString('en-IN')} net sales compared to ₹${prevMonth.netSales.toLocaleString('en-IN')} in ${prevMonth.month}.`,
        comparisonPeriod: `${lastMonth.month} vs ${prevMonth.month}`,
        supportingMetric: `Net Sales: ₹${lastMonth.netSales.toLocaleString('en-IN')} (${lastMonth.billsCount} bills, ${lastMonth.totalNetWeightGrams}g net weight)`,
        suggestedAction: `Align counter staffing and marketing budget in accordance with month-over-month revenue trends.`,
        isRecommendation: false,
      });
    }

    return {
      generatedAt: new Date().toISOString(),
      period: {
        startDate: query?.startDate || null,
        endDate: query?.endDate || null,
      },
      insights,
      suggestedTargets,
      disclaimers: {
        profitDisclaimer:
          'Cost of Goods Sold (COGS), wholesale purchase rates, and operational overheads are not recorded in the sales schema; reported numbers represent historical sales revenue and must not be interpreted as net shop profit or gross margin.',
        inventoryDisclaimer:
          'Stock-on-hand, batch reorder thresholds, and warehouse replenishment alerts require a separate Inventory Management model and will be supported in an upcoming phase.',
      },
    };
  }

  /**
   * Export Sales Register as secure CSV
   */
  async exportSalesRegisterCsv(filter: { startDate?: string; endDate?: string; status?: string }): Promise<string> {
    const where: any = {};
    if (filter.status) {
      where.status = filter.status;
    } else {
      where.status = 'ACTIVE';
    }
    where.isCurrent = true;

    if (filter.startDate || filter.endDate) {
      where.invoiceDate = {};
      if (filter.startDate) where.invoiceDate.gte = new Date(filter.startDate);
      if (filter.endDate) where.invoiceDate.lte = new Date(filter.endDate);
    }

    const invoices = await this.prisma.salesInvoice.findMany({
      where,
      include: {
        payments: true,
        createdBy: { select: { name: true } },
      },
      orderBy: { invoiceDate: 'desc' },
    });

    const headers = [
      'Invoice Number',
      'Invoice Date',
      'Customer Name',
      'Customer Phone',
      'Status',
      'Gross Items Amount (INR)',
      'Discount (INR)',
      'Taxable Amount (INR)',
      'GST Rate (%)',
      'CGST (INR)',
      'SGST (INR)',
      'Total Tax (INR)',
      'Round Off (INR)',
      'Net Amount (INR)',
      'Old Gold Deduction (INR)',
      'Paid Amount (INR)',
      'Payment Mode',
      'Billed By',
    ];

    const rows = invoices.map((inv) => [
      inv.invoiceNumber,
      inv.invoiceDate instanceof Date ? inv.invoiceDate.toISOString() : String(inv.invoiceDate),
      inv.customerName,
      inv.customerPhone || '',
      inv.status,
      Number(inv.grossItemsAmount),
      Number(inv.totalDiscount),
      Number(inv.taxableAmount),
      Number(inv.gstRate),
      Number(inv.cgstAmount),
      Number(inv.sgstAmount),
      Number(inv.totalTaxAmount),
      Number(inv.roundOff),
      Number(inv.netAmount),
      Number(inv.oldGoldDeduction || 0),
      Number(inv.paidAmount),
      inv.payments?.[0]?.paymentMode || 'CASH',
      inv.createdBy?.name || '',
    ]);

    return generateCsv(headers, rows);
  }
}
