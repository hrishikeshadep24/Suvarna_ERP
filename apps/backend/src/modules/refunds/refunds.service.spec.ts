import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RefundsService } from './refunds.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  RefundPaymentMethod,
  ReturnSettlementStatus,
  ReturnStatus,
} from '@jewellery-erp/shared';

describe('RefundsService Unit Tests', () => {
  let service: RefundsService;
  let mockPrisma: any;
  let mockLedgerService: any;

  beforeEach(() => {
    mockLedgerService = {
      recordRefund: vi.fn().mockResolvedValue({ id: 'cle-refund-1' }),
    };

    mockPrisma = {
      return: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      refund: {
        create: vi.fn(),
        findUnique: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
      },
      refundSequence: {
        upsert: vi.fn().mockResolvedValue({ year: 2026, lastNumber: 1 }),
      },
      $queryRaw: vi.fn().mockResolvedValue([{ id: 'ret-1' }]),
      $transaction: vi.fn((cb) => cb(mockPrisma)),
    };

    service = new RefundsService(mockPrisma, mockLedgerService);
  });

  describe('processRefund', () => {
    it('should throw NotFoundException if return does not exist', async () => {
      mockPrisma.$queryRaw.mockResolvedValue([]);

      await expect(
        service.processRefund(
          'non-existent',
          { paymentMethod: RefundPaymentMethod.CASH },
          'admin-1',
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject if return status is not ACTIVE', async () => {
      mockPrisma.return.findUnique.mockResolvedValue({
        id: 'ret-1',
        status: 'INVALIDATED',
        settlementStatus: ReturnSettlementStatus.UNSETTLED,
        returnAmount: new Prisma.Decimal('1500.00'),
      });

      await expect(
        service.processRefund(
          'ret-1',
          { paymentMethod: RefundPaymentMethod.CASH },
          'admin-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject if return is already settled as REFUNDED', async () => {
      mockPrisma.return.findUnique.mockResolvedValue({
        id: 'ret-1',
        status: ReturnStatus.ACTIVE,
        settlementStatus: ReturnSettlementStatus.REFUNDED,
        returnNumber: 'RET-2026-0001',
        returnAmount: new Prisma.Decimal('1500.00'),
        refund: { refundNumber: 'REF-2026-0001' },
      });

      await expect(
        service.processRefund(
          'ret-1',
          { paymentMethod: RefundPaymentMethod.CASH },
          'admin-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject if return is already settled as CREDITED (mutual exclusivity)', async () => {
      mockPrisma.return.findUnique.mockResolvedValue({
        id: 'ret-1',
        status: ReturnStatus.ACTIVE,
        settlementStatus: ReturnSettlementStatus.CREDITED,
        returnNumber: 'RET-2026-0001',
        returnAmount: new Prisma.Decimal('1500.00'),
      });

      await expect(
        service.processRefund(
          'ret-1',
          { paymentMethod: RefundPaymentMethod.CASH },
          'admin-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject if input amount does not match return amount (full settlement only)', async () => {
      mockPrisma.return.findUnique.mockResolvedValue({
        id: 'ret-1',
        status: ReturnStatus.ACTIVE,
        settlementStatus: ReturnSettlementStatus.UNSETTLED,
        returnNumber: 'RET-2026-0001',
        returnAmount: new Prisma.Decimal('1500.00'),
      });

      await expect(
        service.processRefund(
          'ret-1',
          { paymentMethod: RefundPaymentMethod.CASH, amount: 1000 },
          'admin-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject if payment method is invalid', async () => {
      mockPrisma.return.findUnique.mockResolvedValue({
        id: 'ret-1',
        status: ReturnStatus.ACTIVE,
        settlementStatus: ReturnSettlementStatus.UNSETTLED,
        returnNumber: 'RET-2026-0001',
        returnAmount: new Prisma.Decimal('1500.00'),
      });

      await expect(
        service.processRefund(
          'ret-1',
          { paymentMethod: 'BITCOIN' as any },
          'admin-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should successfully process refund, update return status, create refund record, and call ledgerService.recordRefund', async () => {
      const originalRemarks = 'Customer returned damaged earring';
      mockPrisma.return.findUnique.mockResolvedValue({
        id: 'ret-1',
        returnNumber: 'RET-2026-0001',
        invoiceId: 'inv-1',
        customerId: 'cust-1',
        status: ReturnStatus.ACTIVE,
        settlementStatus: ReturnSettlementStatus.UNSETTLED,
        returnAmount: new Prisma.Decimal('1500.00'),
        remarks: originalRemarks,
        customer: { id: 'cust-1', name: 'John Doe' },
        invoice: { id: 'inv-1', invoiceNumber: 'INV-2026-0001' },
      });

      mockPrisma.refund.create.mockResolvedValue({
        id: 'ref-1',
        refundNumber: 'REF-2026-0001',
        refundDate: new Date('2026-09-25T10:00:00Z'),
        returnId: 'ret-1',
        invoiceId: 'inv-1',
        customerId: 'cust-1',
        amount: new Prisma.Decimal('1500.00'),
        paymentMethod: RefundPaymentMethod.UPI,
        referenceNo: 'UPI-TXN-123456',
        remarks: 'Paid via GPay',
        createdById: 'admin-1',
        createdAt: new Date('2026-09-25T10:00:00Z'),
        createdBy: { name: 'Admin User' },
        return: { returnNumber: 'RET-2026-0001' },
        invoice: { invoiceNumber: 'INV-2026-0001' },
        customer: { name: 'John Doe' },
      });

      const result = await service.processRefund(
        'ret-1',
        {
          paymentMethod: RefundPaymentMethod.UPI,
          referenceNo: 'UPI-TXN-123456',
          remarks: 'Paid via GPay',
        },
        'admin-1',
      );

      // Verify sequence generated
      expect(mockPrisma.refundSequence.upsert).toHaveBeenCalled();

      // Verify refund created
      expect(mockPrisma.refund.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            refundNumber: 'REF-2026-0001',
            paymentMethod: RefundPaymentMethod.UPI,
            referenceNo: 'UPI-TXN-123456',
            remarks: 'Paid via GPay',
          }),
        }),
      );

      // Verify Return updated to REFUNDED without mutating remarks
      expect(mockPrisma.return.update).toHaveBeenCalledWith({
        where: { id: 'ret-1' },
        data: expect.objectContaining({
          settlementStatus: ReturnSettlementStatus.REFUNDED,
          settledById: 'admin-1',
        }),
      });
      // Ensure remarks was NOT included in return.update data
      const updateCallArg = mockPrisma.return.update.mock.calls[0][0];
      expect(updateCallArg.data.remarks).toBeUndefined();

      // Verify LedgerService.recordRefund was called with referenceReturnId and referenceRefundId
      expect(mockLedgerService.recordRefund).toHaveBeenCalledWith(
        expect.objectContaining({
          customerId: 'cust-1',
          invoiceId: 'inv-1',
          referenceReturnId: 'ret-1',
          referenceRefundId: 'ref-1',
        }),
        mockPrisma,
      );

      // Result validation
      expect(result.refundNumber).toBe('REF-2026-0001');
      expect(result.amount).toBe(1500);
      expect(result.paymentMethod).toBe(RefundPaymentMethod.UPI);
    });
  });

  describe('settleAsCustomerCredit', () => {
    it('should throw NotFoundException if return does not exist', async () => {
      mockPrisma.$queryRaw.mockResolvedValue([]);

      await expect(
        service.settleAsCustomerCredit('non-existent', {}, 'admin-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject if return is already settled as CREDITED', async () => {
      mockPrisma.return.findUnique.mockResolvedValue({
        id: 'ret-1',
        status: ReturnStatus.ACTIVE,
        settlementStatus: ReturnSettlementStatus.CREDITED,
        returnNumber: 'RET-2026-0001',
      });

      await expect(
        service.settleAsCustomerCredit('ret-1', {}, 'admin-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject if return is already settled as REFUNDED', async () => {
      mockPrisma.return.findUnique.mockResolvedValue({
        id: 'ret-1',
        status: ReturnStatus.ACTIVE,
        settlementStatus: ReturnSettlementStatus.REFUNDED,
        returnNumber: 'RET-2026-0001',
        refund: { refundNumber: 'REF-2026-0001' },
      });

      await expect(
        service.settleAsCustomerCredit('ret-1', {}, 'admin-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should successfully settle as customer credit without creating a ledger entry and preserving return remarks', async () => {
      const originalRemarks = 'Item return remarks';
      mockPrisma.return.findUnique.mockResolvedValue({
        id: 'ret-1',
        returnNumber: 'RET-2026-0001',
        invoiceId: 'inv-1',
        customerId: 'cust-1',
        status: ReturnStatus.ACTIVE,
        settlementStatus: ReturnSettlementStatus.UNSETTLED,
        returnAmount: new Prisma.Decimal('2000.00'),
        remarks: originalRemarks,
      });

      mockPrisma.return.update.mockResolvedValue({
        id: 'ret-1',
        returnNumber: 'RET-2026-0001',
        invoiceId: 'inv-1',
        customerId: 'cust-1',
        returnAmount: new Prisma.Decimal('2000.00'),
        remarks: originalRemarks,
        settlementStatus: ReturnSettlementStatus.CREDITED,
        settledAt: new Date('2026-09-25T11:00:00Z'),
        settledById: 'admin-1',
        settlementRemarks: 'Customer chose store credit',
        customer: { name: 'Jane Doe' },
        invoice: { invoiceNumber: 'INV-2026-0002' },
        settledBy: { name: 'Admin User' },
      });

      const result = await service.settleAsCustomerCredit(
        'ret-1',
        { remarks: 'Customer chose store credit' },
        'admin-1',
      );

      // Verify return updated
      expect(mockPrisma.return.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'ret-1' },
          data: expect.objectContaining({
            settlementStatus: ReturnSettlementStatus.CREDITED,
            settledById: 'admin-1',
            settlementRemarks: 'Customer chose store credit',
          }),
        }),
      );
      // Ensure original return remarks NOT modified
      const updateData = mockPrisma.return.update.mock.calls[0][0].data;
      expect(updateData.remarks).toBeUndefined();

      // CRITICAL: Ensure NO ledger entry was created
      expect(mockLedgerService.recordRefund).not.toHaveBeenCalled();

      // Verify output
      expect(result.settlementStatus).toBe(ReturnSettlementStatus.CREDITED);
      expect(result.returnAmount).toBe(2000);
      expect(result.settlementRemarks).toBe('Customer chose store credit');
      expect(result.refund).toBeNull();
    });
  });

  describe('getReturnSettlement', () => {
    it('should return settlement details for a credited return', async () => {
      mockPrisma.return.findUnique.mockResolvedValue({
        id: 'ret-1',
        returnNumber: 'RET-2026-0001',
        returnAmount: new Prisma.Decimal('2500.00'),
        settlementStatus: ReturnSettlementStatus.CREDITED,
        settledAt: new Date('2026-09-25T12:00:00Z'),
        settledById: 'admin-1',
        settlementRemarks: 'Store credit',
        settledBy: { name: 'Admin' },
        refund: null,
      });

      const result = await service.getReturnSettlement('ret-1');
      expect(result.settlementStatus).toBe(ReturnSettlementStatus.CREDITED);
      expect(result.returnAmount).toBe(2500);
      expect(result.refund).toBeNull();
    });
  });
});
