import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ExpensesService } from './expenses.service';
import { PrismaService } from '../../prisma.service';
import { ExpenseCategory } from '@jewellery-erp/shared';

describe('ExpensesService', () => {
  let service: ExpensesService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      $transaction: vi.fn(async (cb) => cb(prisma)),
      expense: {
        count: vi.fn(),
        create: vi.fn(),
        findMany: vi.fn(),
      },
    };
    service = new ExpensesService(prisma as unknown as PrismaService);
  });

  describe('createExpense', () => {
    it('creates an expense successfully with formatted sequence number', async () => {
      prisma.expense.count.mockResolvedValue(4);
      prisma.expense.create.mockResolvedValue({
        id: 'exp-1',
        expenseNumber: `EXP-${new Date().getFullYear()}-00005`,
        expenseDate: new Date('2026-10-15'),
        category: ExpenseCategory.RENT,
        amount: 25000,
        paymentMode: 'BANK_TRANSFER',
        payeeName: 'Landlord Properties',
        referenceNumber: 'TXN-999',
        description: 'Monthly showroom rent',
        createdById: 'user-admin',
        createdAt: new Date('2026-10-15'),
        createdBy: { id: 'user-admin', name: 'Admin User', role: 'ADMIN' },
      });

      const result = await service.createExpense(
        {
          category: ExpenseCategory.RENT,
          amount: 25000,
          paymentMode: 'BANK_TRANSFER',
          payeeName: 'Landlord Properties',
          referenceNumber: 'TXN-999',
          description: 'Monthly showroom rent',
          expenseDate: '2026-10-15',
        },
        'user-admin',
      );

      expect(result.id).toBe('exp-1');
      expect(result.expenseNumber).toContain('EXP-');
      expect(result.amount).toBe(25000);
      expect(result.category).toBe(ExpenseCategory.RENT);
      expect(prisma.expense.create).toHaveBeenCalled();
    });

    it('rejects zero or negative expense amount', async () => {
      await expect(
        service.createExpense(
          {
            category: ExpenseCategory.MISC,
            amount: 0,
            description: 'Test',
          },
          'user-admin',
        ),
      ).rejects.toThrow('Expense amount must be greater than zero');
    });

    it('rejects empty description', async () => {
      await expect(
        service.createExpense(
          {
            category: ExpenseCategory.MISC,
            amount: 500,
            description: '   ',
          },
          'user-admin',
        ),
      ).rejects.toThrow('Expense description is required');
    });
  });

  describe('getExpenseSummary', () => {
    it('computes total expenses and category breakdown accurately', async () => {
      prisma.expense.findMany.mockResolvedValue([
        { category: ExpenseCategory.RENT, amount: 30000 },
        { category: ExpenseCategory.SALARIES, amount: 50000 },
        { category: ExpenseCategory.RENT, amount: 10000 },
        { category: ExpenseCategory.ELECTRICITY, amount: 10000 },
      ]);

      const summary = await service.getExpenseSummary('2026-10-01', '2026-10-31');

      expect(summary.totalExpenses).toBe(100000);
      expect(summary.expenseCount).toBe(4);
      expect(summary.breakdownByCategory.length).toBe(3);

      const rentBreakdown = summary.breakdownByCategory.find(
        (b) => b.category === ExpenseCategory.RENT,
      );
      expect(rentBreakdown?.totalAmount).toBe(40000);
      expect(rentBreakdown?.percentage).toBe(40);
    });
  });
});
