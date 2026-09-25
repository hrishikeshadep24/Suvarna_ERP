import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LedgerService } from './ledger.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { LedgerEntryType, LedgerEntryStatus } from '@jewellery-erp/shared';

describe('LedgerService', () => {
  let ledgerService: LedgerService;
  let mockPrismaService: any;

  // In-memory mock store for simulating Prisma DB tables and relations
  let customerStore: Map<string, any>;
  let ledgerStore: Array<any>;
  let invoiceStore: Map<string, any>;

  beforeEach(() => {
    customerStore = new Map();
    ledgerStore = [];
    invoiceStore = new Map();

    mockPrismaService = {
      customer: {
        findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
          return customerStore.get(where.id) || null;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
          const cust = customerStore.get(where.id);
          if (!cust) throw new Error('Customer not found');
          const updated = { ...cust, ...data };
          customerStore.set(where.id, updated);
          return updated;
        }),
      },
      customerLedgerEntry: {
        create: vi.fn(async ({ data }: { data: any }) => {
          const entry = {
            id: `entry-${ledgerStore.length + 1}`,
            customerId: data.customerId,
            date: data.date || new Date(),
            entryType: data.entryType,
            debitAmount: new Prisma.Decimal(data.debitAmount || 0),
            creditAmount: new Prisma.Decimal(data.creditAmount || 0),
            runningBalance: new Prisma.Decimal(data.runningBalance || 0),
            status: data.status || LedgerEntryStatus.ACTIVE,
            referenceInvoiceId: data.referenceInvoiceId || null,
            referencePaymentId: data.referencePaymentId || null,
            remarks: data.remarks || null,
            metadata: data.metadata || null,
            createdAt: new Date(),
          };
          ledgerStore.push(entry);
          return entry;
        }),
        findMany: vi.fn(async ({ where, orderBy }: { where: any; orderBy?: any }) => {
          let results = ledgerStore.filter((e) => {
            if (where.customerId && e.customerId !== where.customerId) return false;
            if (where.status && e.status !== where.status) return false;
            return true;
          });
          // Sort chronologically
          results.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
          return results;
        }),
        findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
          return ledgerStore.find((e) => e.id === where.id) || null;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
          const entry = ledgerStore.find((e) => e.id === where.id);
          if (!entry) throw new Error('Entry not found');
          Object.assign(entry, data);
          return entry;
        }),
        updateMany: vi.fn(async ({ where, data }: { where: any; data: any }) => {
          let count = 0;
          for (const e of ledgerStore) {
            let match = true;
            if (where.customerId && e.customerId !== where.customerId) match = false;
            if (where.referenceInvoiceId && e.referenceInvoiceId !== where.referenceInvoiceId) match = false;
            if (where.status && e.status !== where.status) match = false;
            if (match) {
              Object.assign(e, data);
              count++;
            }
          }
          return { count };
        }),
      },
      salesInvoice: {
        findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
          return invoiceStore.get(where.id) || null;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
          const inv = invoiceStore.get(where.id);
          if (!inv) throw new Error('Invoice not found');
          const updated = { ...inv, ...data };
          invoiceStore.set(where.id, updated);
          return updated;
        }),
      },
      $transaction: vi.fn(async (callback) => {
        return await callback(mockPrismaService);
      }),
    };

    ledgerService = new LedgerService(mockPrismaService);
  });

  const setupCustomer = (id: string, name: string, opening = 0, type: 'DEBIT' | 'CREDIT' = 'DEBIT') => {
    const cust = {
      id,
      name,
      phone: '9876543210',
      email: `${name.toLowerCase()}@example.com`,
      openingBalance: new Prisma.Decimal(opening),
      openingBalanceType: type,
      currentBalance: new Prisma.Decimal(type === 'CREDIT' ? -opening : opening),
      isActive: true,
      createdAt: new Date(),
    };
    customerStore.set(id, cust);
    return cust;
  };

  describe('1. Opening Balance Semantics', () => {
    it('should record DEBIT opening balance as positive receivable balance', async () => {
      setupCustomer('cust-1', 'Ramesh', 0);

      const entry = await ledgerService.recordOpeningBalance({
        customerId: 'cust-1',
        amount: 5000.0,
        type: 'DEBIT',
      });

      expect(entry.entryType).toBe(LedgerEntryType.OPENING_BALANCE);
      expect(entry.debitAmount).toBe(5000.0);
      expect(entry.creditAmount).toBe(0.0);

      const customer = customerStore.get('cust-1');
      expect(customer.currentBalance.toNumber()).toBe(5000.0);
    });

    it('should record CREDIT opening balance as negative advance credit balance', async () => {
      setupCustomer('cust-2', 'Suresh', 0);

      const entry = await ledgerService.recordOpeningBalance({
        customerId: 'cust-2',
        amount: 3000.0,
        type: 'CREDIT',
      });

      expect(entry.entryType).toBe(LedgerEntryType.OPENING_BALANCE);
      expect(entry.debitAmount).toBe(0.0);
      expect(entry.creditAmount).toBe(3000.0);

      const customer = customerStore.get('cust-2');
      expect(customer.currentBalance.toNumber()).toBe(-3000.0);
    });

    it('should reject zero or negative opening balance amount', async () => {
      setupCustomer('cust-1', 'Ramesh', 0);

      await expect(
        ledgerService.recordOpeningBalance({ customerId: 'cust-1', amount: 0, type: 'DEBIT' }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        ledgerService.recordOpeningBalance({ customerId: 'cust-1', amount: -500, type: 'DEBIT' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('2. Sales & Payment Representation', () => {
    it('should record SALE entry as DEBIT and increase customer receivable', async () => {
      setupCustomer('cust-1', 'Ramesh', 0);

      const entry = await ledgerService.recordSale({
        customerId: 'cust-1',
        invoiceId: 'inv-101',
        invoiceNumber: 'INV-2026-001',
        netAmount: 25000.0,
      });

      expect(entry.entryType).toBe(LedgerEntryType.SALE);
      expect(entry.debitAmount).toBe(25000.0);
      expect(entry.creditAmount).toBe(0.0);

      const customer = customerStore.get('cust-1');
      expect(customer.currentBalance.toNumber()).toBe(25000.0);
    });

    it('should record PAYMENT entry as CREDIT and reduce customer receivable', async () => {
      setupCustomer('cust-1', 'Ramesh', 0);
      await ledgerService.recordSale({
        customerId: 'cust-1',
        invoiceId: 'inv-101',
        invoiceNumber: 'INV-2026-001',
        netAmount: 25000.0,
      });

      const paymentEntry = await ledgerService.recordPayment({
        customerId: 'cust-1',
        paymentReceiptId: 'rcpt-501',
        receiptNumber: 'RCPT-501',
        amount: 15000.0,
      });

      expect(paymentEntry.entryType).toBe(LedgerEntryType.PAYMENT);
      expect(paymentEntry.debitAmount).toBe(0.0);
      expect(paymentEntry.creditAmount).toBe(15000.0);

      const customer = customerStore.get('cust-1');
      expect(customer.currentBalance.toNumber()).toBe(10000.0); // 25000 - 15000 = 10000
    });
  });

  describe('3. Required Return / Refund / Customer Credit Scenarios (No Double Counting)', () => {
    it('Scenario A: Sale + full payment + return + full refund results in 0.00 balance', async () => {
      setupCustomer('cust-a', 'Customer A', 0);

      // 1. Sale ₹10,000 (DEBIT)
      await ledgerService.recordSale({
        customerId: 'cust-a',
        invoiceId: 'inv-a',
        invoiceNumber: 'INV-A',
        netAmount: 10000.0,
      });
      expect(customerStore.get('cust-a').currentBalance.toNumber()).toBe(10000.0);

      // 2. Full payment ₹10,000 (CREDIT)
      await ledgerService.recordPayment({
        customerId: 'cust-a',
        paymentReceiptId: 'rcpt-a',
        amount: 10000.0,
      });
      expect(customerStore.get('cust-a').currentBalance.toNumber()).toBe(0.0);

      // 3. Return ₹10,000 (CREDIT to customer account for returned goods)
      await ledgerService.recordReturn({
        customerId: 'cust-a',
        invoiceId: 'inv-a',
        amount: 10000.0,
      });
      expect(customerStore.get('cust-a').currentBalance.toNumber()).toBe(-10000.0);

      // 4. Full refund ₹10,000 (DEBIT - cash payout to customer)
      await ledgerService.recordRefund({
        customerId: 'cust-a',
        invoiceId: 'inv-a',
        amount: 10000.0,
      });

      // Final customer balance MUST be exactly 0.00
      const finalBalance = customerStore.get('cust-a').currentBalance.toNumber();
      expect(finalBalance).toBe(0.0);

      // Statement verification
      const statement = await ledgerService.getCustomerStatement('cust-a');
      expect(statement.totalDebits).toBe(20000.0); // 10000 sale + 10000 refund
      expect(statement.totalCredits).toBe(20000.0); // 10000 payment + 10000 return
      expect(statement.netBalance).toBe(0.0);
      expect(statement.isReconciled).toBe(true);
    });

    it('Scenario B: Sale + full payment + return + customer credit results in -10,000.00 balance (no double counting)', async () => {
      setupCustomer('cust-b', 'Customer B', 0);

      // 1. Sale ₹10,000
      await ledgerService.recordSale({
        customerId: 'cust-b',
        invoiceId: 'inv-b',
        invoiceNumber: 'INV-B',
        netAmount: 10000.0,
      });

      // 2. Full payment ₹10,000
      await ledgerService.recordPayment({
        customerId: 'cust-b',
        paymentReceiptId: 'rcpt-b',
        amount: 10000.0,
      });

      // 3. Return ₹10,000 retained as store credit
      // The return itself credits the customer account. No second credit is created.
      await ledgerService.recordReturn({
        customerId: 'cust-b',
        invoiceId: 'inv-b',
        amount: 10000.0,
        remarks: 'Returned for store credit',
      });

      // Final balance is -10000.00 (Customer has ₹10,000 available store credit)
      const finalBalance = customerStore.get('cust-b').currentBalance.toNumber();
      expect(finalBalance).toBe(-10000.0);

      // Statement verification: exactly 1 sale, 1 payment, 1 return
      const statement = await ledgerService.getCustomerStatement('cust-b');
      expect(statement.entriesCount).toBe(3);
      expect(statement.totalDebits).toBe(10000.0);
      expect(statement.totalCredits).toBe(20000.0);
      expect(statement.netBalance).toBe(-10000.0);
      expect(statement.isReconciled).toBe(true);
    });

    it('Scenario C: Partial return (4,000 of 10,000) + refund results in 0.00 balance', async () => {
      setupCustomer('cust-c', 'Customer C', 0);

      // 1. Sale ₹10,000
      await ledgerService.recordSale({
        customerId: 'cust-c',
        invoiceId: 'inv-c',
        invoiceNumber: 'INV-C',
        netAmount: 10000.0,
      });

      // 2. Full payment ₹10,000
      await ledgerService.recordPayment({
        customerId: 'cust-c',
        paymentReceiptId: 'rcpt-c',
        amount: 10000.0,
      });

      // 3. Partial return ₹4,000 (CREDIT)
      await ledgerService.recordReturn({
        customerId: 'cust-c',
        invoiceId: 'inv-c',
        amount: 4000.0,
      });
      expect(customerStore.get('cust-c').currentBalance.toNumber()).toBe(-4000.0);

      // 4. Monetary refund of ₹4,000 (DEBIT)
      await ledgerService.recordRefund({
        customerId: 'cust-c',
        invoiceId: 'inv-c',
        amount: 4000.0,
      });

      // Final balance is 0.00 (Customer kept goods worth 6,000 and paid net 6,000)
      const finalBalance = customerStore.get('cust-c').currentBalance.toNumber();
      expect(finalBalance).toBe(0.0);

      const statement = await ledgerService.getCustomerStatement('cust-c');
      expect(statement.netBalance).toBe(0.0);
      expect(statement.isReconciled).toBe(true);
    });

    it('Scenario D: Partial return (4,000 of 10,000) + customer credit results in -4,000.00 balance', async () => {
      setupCustomer('cust-d', 'Customer D', 0);

      // 1. Sale ₹10,000
      await ledgerService.recordSale({
        customerId: 'cust-d',
        invoiceId: 'inv-d',
        invoiceNumber: 'INV-D',
        netAmount: 10000.0,
      });

      // 2. Full payment ₹10,000
      await ledgerService.recordPayment({
        customerId: 'cust-d',
        paymentReceiptId: 'rcpt-d',
        amount: 10000.0,
      });

      // 3. Partial return ₹4,000 (CREDIT) retained as store credit
      await ledgerService.recordReturn({
        customerId: 'cust-d',
        invoiceId: 'inv-d',
        amount: 4000.0,
        remarks: 'Partial return retained as customer store credit',
      });

      // Final balance is -4000.00 (Customer has ₹4,000 store credit)
      const finalBalance = customerStore.get('cust-d').currentBalance.toNumber();
      expect(finalBalance).toBe(-4000.0);

      const statement = await ledgerService.getCustomerStatement('cust-d');
      expect(statement.netBalance).toBe(-4000.0);
      expect(statement.isReconciled).toBe(true);
    });
  });

  describe('4. Standalone Customer Credit & Financial Adjustment', () => {
    it('should record standalone CUSTOMER_CREDIT as credit', async () => {
      setupCustomer('cust-1', 'Ramesh', 0);

      const entry = await ledgerService.recordCustomerCredit({
        customerId: 'cust-1',
        amount: 1500.0,
        remarks: 'Loyalty scheme credit bonus',
      });

      expect(entry.entryType).toBe(LedgerEntryType.CUSTOMER_CREDIT);
      expect(entry.creditAmount).toBe(1500.0);
      expect(customerStore.get('cust-1').currentBalance.toNumber()).toBe(-1500.0);
    });

    it('should record DEBIT and CREDIT ADJUSTMENT with mandatory reason and creator audit', async () => {
      setupCustomer('cust-1', 'Ramesh', 0);

      // Debit adjustment (correction for undercharge) with reason, remarks, and creator info
      const debitEntry = await ledgerService.recordAdjustment({
        customerId: 'cust-1',
        type: 'DEBIT',
        amount: 250.0,
        reason: 'Making charge correction',
        remarks: 'Previous bill making charge undercount',
        createdBy: {
          id: 'admin-1',
          name: 'Abhishek Admin',
          email: 'admin@suvarna.com',
        },
      });
      expect(debitEntry.entryType).toBe(LedgerEntryType.ADJUSTMENT);
      expect(debitEntry.debitAmount).toBe(250.0);
      expect(debitEntry.creditAmount).toBe(0.0);
      expect(debitEntry.remarks).toBe('Making charge correction - Previous bill making charge undercount');
      expect(debitEntry.metadata).toBeTruthy();
      const meta = JSON.parse(debitEntry.metadata!);
      expect(meta.direction).toBe('DEBIT');
      expect(meta.createdById).toBe('admin-1');
      expect(meta.createdByName).toBe('Abhishek Admin');
      expect(customerStore.get('cust-1').currentBalance.toNumber()).toBe(250.0);

      // Credit adjustment (goodwill waiver)
      const creditEntry = await ledgerService.recordAdjustment({
        customerId: 'cust-1',
        type: 'CREDIT',
        amount: 250.0,
        reason: 'Goodwill rounding discount waiver',
      });
      expect(creditEntry.entryType).toBe(LedgerEntryType.ADJUSTMENT);
      expect(creditEntry.debitAmount).toBe(0.0);
      expect(creditEntry.creditAmount).toBe(250.0);
      expect(creditEntry.remarks).toBe('Goodwill rounding discount waiver');
      expect(customerStore.get('cust-1').currentBalance.toNumber()).toBe(0.0);
    });

    it('should reject ADJUSTMENT without reason or remarks', async () => {
      setupCustomer('cust-1', 'Ramesh', 0);

      await expect(
        ledgerService.recordAdjustment({
          customerId: 'cust-1',
          type: 'DEBIT',
          amount: 100,
          reason: '   ',
          remarks: '   ',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject ADJUSTMENT for non-existent customer', async () => {
      await expect(
        ledgerService.recordAdjustment({
          customerId: 'non-existent-cust',
          type: 'DEBIT',
          amount: 100,
          reason: 'Correction',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject ADJUSTMENT with invalid amount <= 0', async () => {
      setupCustomer('cust-1', 'Ramesh', 0);

      await expect(
        ledgerService.recordAdjustment({
          customerId: 'cust-1',
          type: 'DEBIT',
          amount: 0,
          reason: 'Zero amount test',
        }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        ledgerService.recordAdjustment({
          customerId: 'cust-1',
          type: 'CREDIT',
          amount: -50,
          reason: 'Negative amount test',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('5. Bill Versioning Handling (Historical Versions Excluded)', () => {
    it('should supersede previous invoice ledger entry when a new version is recorded', async () => {
      setupCustomer('cust-1', 'Ramesh', 0);

      // Original invoice v1: ₹10,000
      invoiceStore.set('inv-v1', { id: 'inv-v1', customerId: 'cust-1', invoiceNumber: 'INV-100', version: 1 });
      await ledgerService.recordSale({
        customerId: 'cust-1',
        invoiceId: 'inv-v1',
        invoiceNumber: 'INV-100',
        netAmount: 10000.0,
      });
      expect(customerStore.get('cust-1').currentBalance.toNumber()).toBe(10000.0);

      // Edited invoice v2: ₹12,000 replacing v1
      invoiceStore.set('inv-v2', {
        id: 'inv-v2',
        customerId: 'cust-1',
        invoiceNumber: 'INV-100',
        version: 2,
        parentInvoiceId: 'inv-v1',
      });
      await ledgerService.recordSale({
        customerId: 'cust-1',
        invoiceId: 'inv-v2',
        invoiceNumber: 'INV-100',
        parentInvoiceId: 'inv-v1',
        netAmount: 12000.0,
      });

      // v1 ledger entry must now be SUPERSEDED
      const v1Entry = ledgerStore.find((e) => e.referenceInvoiceId === 'inv-v1');
      expect(v1Entry.status).toBe(LedgerEntryStatus.SUPERSEDED);

      // Customer balance must reflect ONLY the active v2 (₹12,000), NOT both (₹22,000)
      const currentBalance = customerStore.get('cust-1').currentBalance.toNumber();
      expect(currentBalance).toBe(12000.0);

      const statement = await ledgerService.getCustomerStatement('cust-1');
      expect(statement.totalDebits).toBe(12000.0);
      expect(statement.netBalance).toBe(12000.0);
      expect(statement.isReconciled).toBe(true);
    });
  });

  describe('6. Bill Invalidation & Restoration', () => {
    it('should exclude invalidated invoice from active customer balance', async () => {
      setupCustomer('cust-1', 'Ramesh', 0);
      invoiceStore.set('inv-101', { id: 'inv-101', customerId: 'cust-1', invoiceNumber: 'INV-101', status: 'ACTIVE' });

      await ledgerService.recordSale({
        customerId: 'cust-1',
        invoiceId: 'inv-101',
        invoiceNumber: 'INV-101',
        netAmount: 50000.0,
      });
      expect(customerStore.get('cust-1').currentBalance.toNumber()).toBe(50000.0);

      // Invalidate invoice
      await ledgerService.invalidateInvoice('inv-101');

      // Invoice status and ledger entry status must be INVALIDATED
      expect(invoiceStore.get('inv-101').status).toBe('INVALIDATED');
      const entry = ledgerStore.find((e) => e.referenceInvoiceId === 'inv-101');
      expect(entry.status).toBe(LedgerEntryStatus.INVALIDATED);

      // Balance must return to 0 (invalidated bill does not contribute)
      expect(customerStore.get('cust-1').currentBalance.toNumber()).toBe(0.0);

      const statement = await ledgerService.getCustomerStatement('cust-1');
      expect(statement.totalDebits).toBe(0.0);
      expect(statement.netBalance).toBe(0.0);
      expect(statement.isReconciled).toBe(true);
    });

    it('should restore invalidated invoice and recalculate balance', async () => {
      setupCustomer('cust-1', 'Ramesh', 0);
      invoiceStore.set('inv-101', { id: 'inv-101', customerId: 'cust-1', invoiceNumber: 'INV-101', status: 'ACTIVE' });

      await ledgerService.recordSale({
        customerId: 'cust-1',
        invoiceId: 'inv-101',
        invoiceNumber: 'INV-101',
        netAmount: 50000.0,
      });

      await ledgerService.invalidateInvoice('inv-101');
      expect(customerStore.get('cust-1').currentBalance.toNumber()).toBe(0.0);

      // Restore invoice
      await ledgerService.restoreInvoice('inv-101');
      expect(invoiceStore.get('inv-101').status).toBe('ACTIVE');

      const entry = ledgerStore.find((e) => e.referenceInvoiceId === 'inv-101');
      expect(entry.status).toBe(LedgerEntryStatus.ACTIVE);

      // Balance must contribute again (₹50,000)
      expect(customerStore.get('cust-1').currentBalance.toNumber()).toBe(50000.0);
    });
  });

  describe('7. Customer Isolation & Chronological Integrity', () => {
    it('should strictly isolate ledger entries and balances between different customers', async () => {
      setupCustomer('cust-1', 'Customer One', 0);
      setupCustomer('cust-2', 'Customer Two', 0);

      await ledgerService.recordSale({
        customerId: 'cust-1',
        invoiceId: 'inv-1',
        invoiceNumber: 'INV-1',
        netAmount: 15000.0,
      });

      await ledgerService.recordSale({
        customerId: 'cust-2',
        invoiceId: 'inv-2',
        invoiceNumber: 'INV-2',
        netAmount: 40000.0,
      });

      await ledgerService.recordPayment({
        customerId: 'cust-1',
        paymentReceiptId: 'rcpt-1',
        amount: 5000.0,
      });

      // Cust 1: 15000 - 5000 = 10000
      expect(customerStore.get('cust-1').currentBalance.toNumber()).toBe(10000.0);
      // Cust 2: 40000
      expect(customerStore.get('cust-2').currentBalance.toNumber()).toBe(40000.0);

      const stmt1 = await ledgerService.getCustomerStatement('cust-1');
      const stmt2 = await ledgerService.getCustomerStatement('cust-2');

      expect(stmt1.entriesCount).toBe(2);
      expect(stmt1.netBalance).toBe(10000.0);
      expect(stmt2.entriesCount).toBe(1);
      expect(stmt2.netBalance).toBe(40000.0);
    });

    it('should maintain exact Decimal precision without floating-point drift', async () => {
      setupCustomer('cust-dec', 'Decimal Precision Customer', 0);

      // Test with values that trigger standard binary floating point drift: 0.10 + 0.20 != 0.30
      await ledgerService.recordSale({
        customerId: 'cust-dec',
        invoiceId: 'inv-dec-1',
        invoiceNumber: 'INV-DEC-1',
        netAmount: 70000.1,
      });

      await ledgerService.recordPayment({
        customerId: 'cust-dec',
        paymentReceiptId: 'rcpt-dec-1',
        amount: 20000.2,
      });

      const balance = customerStore.get('cust-dec').currentBalance;
      // Exact arithmetic: 70000.10 - 20000.20 = 49999.90
      expect(balance.toString()).toBe('49999.9');
      expect(balance.toNumber()).toBe(49999.9);
    });
  });
});
