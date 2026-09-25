import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LedgerController } from './ledger.controller';
import { UserRole } from '@jewellery-erp/shared';

describe('LedgerController', () => {
  let ledgerController: LedgerController;
  let mockLedgerService: any;

  beforeEach(() => {
    mockLedgerService = {
      getCustomerStatement: vi.fn(),
      getCustomerEntries: vi.fn(),
      recalculateCustomerBalance: vi.fn(),
    };
    ledgerController = new LedgerController(mockLedgerService);
  });

  it('should return customer statement', async () => {
    const mockStatement = {
      customerId: 'cust-1',
      customerName: 'Ramesh',
      currentBalance: 5000,
      totalDebits: 10000,
      totalCredits: 5000,
      netBalance: 5000,
      isReconciled: true,
      entriesCount: 2,
      breakdownByType: {},
      entries: [],
    };
    mockLedgerService.getCustomerStatement.mockResolvedValue(mockStatement);

    const result = await ledgerController.getStatement('cust-1');
    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockStatement);
    expect(mockLedgerService.getCustomerStatement).toHaveBeenCalledWith('cust-1');
  });

  it('should return ledger entries with optional status filter', async () => {
    mockLedgerService.getCustomerEntries.mockResolvedValue([]);

    const result = await ledgerController.getLedger('cust-1', 'ACTIVE');
    expect(result.success).toBe(true);
    expect(mockLedgerService.getCustomerEntries).toHaveBeenCalledWith('cust-1', {
      status: 'ACTIVE',
      startDate: undefined,
      endDate: undefined,
      entryType: undefined,
      search: undefined,
    });
  });

  it('should pass full filter criteria to getCustomerEntries', async () => {
    mockLedgerService.getCustomerEntries.mockResolvedValue([]);

    const result = await ledgerController.getLedger(
      'cust-1',
      'ACTIVE',
      'SALE',
      '2026-01-01',
      '2026-03-31',
      'INV-001'
    );
    expect(result.success).toBe(true);
    expect(mockLedgerService.getCustomerEntries).toHaveBeenCalledWith('cust-1', {
      status: 'ACTIVE',
      startDate: '2026-01-01',
      endDate: '2026-03-31',
      entryType: 'SALE',
      search: 'INV-001',
    });
  });

  it('should recalculate balance and return reconciliation result', async () => {
    mockLedgerService.recalculateCustomerBalance.mockResolvedValue(7500);
    mockLedgerService.getCustomerStatement.mockResolvedValue({
      currentBalance: 7500,
      isReconciled: true,
    });

    const result = await ledgerController.recalculateBalance('cust-1');
    expect(result.success).toBe(true);
    expect(result.data?.currentBalance).toBe(7500);
    expect(result.data?.isReconciled).toBe(true);
    expect(mockLedgerService.recalculateCustomerBalance).toHaveBeenCalledWith('cust-1');
  });

  describe('createAdjustment', () => {
    it('should create DEBIT adjustment with admin creator information', async () => {
      const mockEntry = {
        id: 'adj-1',
        customerId: 'cust-1',
        entryType: 'ADJUSTMENT',
        debitAmount: 500,
        creditAmount: 0,
        runningBalance: 5500,
        status: 'ACTIVE',
        remarks: 'Making charge discrepancy - Undercharge on invoice',
      };
      mockLedgerService.recordAdjustment = vi.fn().mockResolvedValue(mockEntry);

      const adminUser = {
        id: 'admin-1',
        name: 'Abhishek Admin',
        email: 'admin@suvarna.com',
        role: UserRole.ADMIN,
      };

      const result = await ledgerController.createAdjustment(
        'cust-1',
        {
          type: 'DEBIT',
          amount: 500,
          reason: 'Making charge discrepancy',
          remarks: 'Undercharge on invoice',
        },
        adminUser,
      );

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockEntry);
      expect(mockLedgerService.recordAdjustment).toHaveBeenCalledWith({
        customerId: 'cust-1',
        type: 'DEBIT',
        amount: 500,
        reason: 'Making charge discrepancy',
        remarks: 'Undercharge on invoice',
        createdBy: {
          id: 'admin-1',
          name: 'Abhishek Admin',
          email: 'admin@suvarna.com',
        },
      });
    });

    it('should reject invalid amount <= 0', async () => {
      await expect(
        ledgerController.createAdjustment(
          'cust-1',
          {
            type: 'DEBIT',
            amount: 0,
            reason: 'Test zero',
          },
          { id: 'admin-1', role: UserRole.ADMIN },
        ),
      ).rejects.toThrow();

      await expect(
        ledgerController.createAdjustment(
          'cust-1',
          {
            type: 'DEBIT',
            amount: -100,
            reason: 'Test negative',
          },
          { id: 'admin-1', role: UserRole.ADMIN },
        ),
      ).rejects.toThrow();
    });

    it('should reject missing or empty reason', async () => {
      await expect(
        ledgerController.createAdjustment(
          'cust-1',
          {
            type: 'CREDIT',
            amount: 200,
            reason: '   ',
          },
          { id: 'admin-1', role: UserRole.ADMIN },
        ),
      ).rejects.toThrow();
    });
  });
});
