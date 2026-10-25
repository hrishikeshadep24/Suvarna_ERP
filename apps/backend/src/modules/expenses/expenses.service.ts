import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import {
  CreateExpenseInput,
  ExpenseDto,
  ExpenseSummaryDto,
  ExpenseCategoryBreakdownDto,
  PaginatedResponse,
} from '@jewellery-erp/shared';
import { roundCurrency } from '../analytics/analytics.calculator';

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Helper: Generate unique expense number EXP-YYYY-NNNNN
   */
  private async generateExpenseNumber(tx: any): Promise<string> {
    const year = new Date().getFullYear();
    const count = await tx.expense.count();
    const nextNum = (count + 1).toString().padStart(5, '0');
    return `EXP-${year}-${nextNum}`;
  }

  /**
   * Create an operating expense record
   */
  async createExpense(dto: CreateExpenseInput, userId: string): Promise<ExpenseDto> {
    if (!dto.amount || Number(dto.amount) <= 0) {
      throw new BadRequestException('Expense amount must be greater than zero');
    }
    if (!dto.description || dto.description.trim().length === 0) {
      throw new BadRequestException('Expense description is required');
    }

    const expenseDate = dto.expenseDate ? new Date(dto.expenseDate) : new Date();

    const result = await this.prisma.$transaction(async (tx) => {
      const expenseNumber = await this.generateExpenseNumber(tx);
      const expense = await tx.expense.create({
        data: {
          expenseNumber,
          expenseDate,
          category: dto.category,
          amount: roundCurrency(Number(dto.amount)),
          paymentMode: dto.paymentMode || 'CASH',
          payeeName: dto.payeeName?.trim() || null,
          referenceNumber: dto.referenceNumber?.trim() || null,
          description: dto.description.trim(),
          createdById: userId,
        },
        include: {
          createdBy: {
            select: { id: true, name: true, role: true },
          },
        },
      });

      return expense;
    });

    return {
      id: result.id,
      expenseNumber: result.expenseNumber,
      expenseDate: result.expenseDate.toISOString(),
      category: result.category,
      amount: Number(result.amount),
      paymentMode: result.paymentMode,
      referenceNumber: result.referenceNumber,
      payeeName: result.payeeName,
      description: result.description,
      createdById: result.createdById,
      createdByName: result.createdBy?.name || null,
      createdAt: result.createdAt.toISOString(),
    };
  }

  /**
   * Get paginated list of expenses with optional filtering
   */
  async getExpenses(query: {
    startDate?: string;
    endDate?: string;
    category?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<ExpenseDto>> {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.startDate || query.endDate) {
      where.expenseDate = {};
      if (query.startDate) {
        where.expenseDate.gte = new Date(query.startDate);
      }
      if (query.endDate) {
        where.expenseDate.lte = new Date(query.endDate);
      }
    }

    if (query.category) {
      where.category = query.category;
    }

    const [total, items] = await Promise.all([
      this.prisma.expense.count({ where }),
      this.prisma.expense.findMany({
        where,
        skip,
        take: limit,
        orderBy: { expenseDate: 'desc' },
        include: {
          createdBy: {
            select: { id: true, name: true },
          },
        },
      }),
    ]);

    return {
      items: items.map((e) => ({
        id: e.id,
        expenseNumber: e.expenseNumber,
        expenseDate: e.expenseDate.toISOString(),
        category: e.category,
        amount: Number(e.amount),
        paymentMode: e.paymentMode,
        referenceNumber: e.referenceNumber,
        payeeName: e.payeeName,
        description: e.description,
        createdById: e.createdById,
        createdByName: e.createdBy?.name || null,
        createdAt: e.createdAt.toISOString(),
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Get expense summary aggregation for period
   */
  async getExpenseSummary(startDate?: string, endDate?: string): Promise<ExpenseSummaryDto> {
    const where: any = {};
    if (startDate || endDate) {
      where.expenseDate = {};
      if (startDate) {
        where.expenseDate.gte = new Date(startDate);
      }
      if (endDate) {
        where.expenseDate.lte = new Date(endDate);
      }
    }

    const expenses = await this.prisma.expense.findMany({
      where,
      select: {
        category: true,
        amount: true,
      },
    });

    const totalExpenses = roundCurrency(
      expenses.reduce((acc, curr) => acc + Number(curr.amount), 0),
    );

    const categoryMap = new Map<string, { totalAmount: number; count: number }>();
    for (const exp of expenses) {
      const existing = categoryMap.get(exp.category) || { totalAmount: 0, count: 0 };
      existing.totalAmount = roundCurrency(existing.totalAmount + Number(exp.amount));
      existing.count += 1;
      categoryMap.set(exp.category, existing);
    }

    const breakdownByCategory: ExpenseCategoryBreakdownDto[] = Array.from(
      categoryMap.entries(),
    ).map(([cat, val]) => ({
      category: cat,
      totalAmount: val.totalAmount,
      count: val.count,
      percentage:
        totalExpenses > 0 ? roundCurrency((val.totalAmount / totalExpenses) * 100) : 0,
    }));

    return {
      period: {
        startDate: startDate || null,
        endDate: endDate || null,
      },
      totalExpenses,
      expenseCount: expenses.length,
      breakdownByCategory: breakdownByCategory.sort((a, b) => b.totalAmount - a.totalAmount),
    };
  }
}
