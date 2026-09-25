import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ReturnsService } from './returns.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ReturnReason, ReturnStatus } from '@jewellery-erp/shared';

describe('ReturnsService Unit Tests', () => {
  let service: ReturnsService;
  let mockPrisma: any;
  let mockLedgerService: any;

  beforeEach(() => {
    mockLedgerService = {
      recordReturn: vi.fn().mockResolvedValue({ id: 'cle-1' }),
    };

    mockPrisma = {
      salesInvoice: {
        findUnique: vi.fn(),
      },
      customer: {
        findUnique: vi.fn(),
      },
      salesInvoiceItem: {
        findMany: vi.fn(),
      },
      return: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        count: vi.fn(),
      },
      returnItem: {
        create: vi.fn(),
      },
      $queryRaw: vi.fn(),
      $executeRaw: vi.fn(),
      $transaction: vi.fn((cb) => cb(mockPrisma)),
    };

    service = new ReturnsService(mockPrisma, mockLedgerService);
  });

  describe('createReturn Validation', () => {
    it('should reject when items array is empty', async () => {
      await expect(
        service.createReturn(
          {
            invoiceId: 'inv-1',
            customerId: 'cust-1',
            reason: ReturnReason.DEFECTIVE,
            items: [],
          },
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject when return reason is invalid', async () => {
      await expect(
        service.createReturn(
          {
            invoiceId: 'inv-1',
            customerId: 'cust-1',
            reason: 'NON_EXISTENT_REASON' as any,
            items: [{ invoiceItemId: 'item-1', returnAmount: 500 }],
          },
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject when item return amount is zero or negative', async () => {
      await expect(
        service.createReturn(
          {
            invoiceId: 'inv-1',
            customerId: 'cust-1',
            reason: ReturnReason.DEFECTIVE,
            items: [{ invoiceItemId: 'item-1', returnAmount: 0 }],
          },
          'user-1',
        ),
      ).rejects.toThrow('must be greater than zero');
    });

    it('should reject when invoice is not found', async () => {
      mockPrisma.$queryRaw.mockResolvedValueOnce([]); // invoice lock query returns empty

      await expect(
        service.createReturn(
          {
            invoiceId: 'inv-missing',
            customerId: 'cust-1',
            reason: ReturnReason.DEFECTIVE,
            items: [{ invoiceItemId: 'item-1', returnAmount: 1000 }],
          },
          'user-1',
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject when invoice is walk-in without customer', async () => {
      mockPrisma.$queryRaw.mockResolvedValueOnce([
        {
          id: 'inv-1',
          customerId: null,
          invoiceNumber: 'INV-100',
          status: 'ACTIVE',
          isCurrent: true,
          netAmount: new Prisma.Decimal('10000.00'),
        },
      ]);

      await expect(
        service.createReturn(
          {
            invoiceId: 'inv-1',
            customerId: 'cust-1',
            reason: ReturnReason.DEFECTIVE,
            items: [{ invoiceItemId: 'item-1', returnAmount: 1000 }],
          },
          'user-1',
        ),
      ).rejects.toThrow('Returns require a valid customer account');
    });

    it('should reject when customer ID does not match invoice customer', async () => {
      mockPrisma.$queryRaw.mockResolvedValueOnce([
        {
          id: 'inv-1',
          customerId: 'cust-A',
          invoiceNumber: 'INV-100',
          status: 'ACTIVE',
          isCurrent: true,
          netAmount: new Prisma.Decimal('10000.00'),
        },
      ]);

      await expect(
        service.createReturn(
          {
            invoiceId: 'inv-1',
            customerId: 'cust-B',
            reason: ReturnReason.DEFECTIVE,
            items: [{ invoiceItemId: 'item-1', returnAmount: 1000 }],
          },
          'user-1',
        ),
      ).rejects.toThrow('Return customer ID does not match the invoice customer ID');
    });

    it('should reject when invoice status is not ACTIVE (e.g. INVALIDATED)', async () => {
      mockPrisma.$queryRaw.mockResolvedValueOnce([
        {
          id: 'inv-1',
          customerId: 'cust-1',
          invoiceNumber: 'INV-100',
          status: 'INVALIDATED',
          isCurrent: true,
          netAmount: new Prisma.Decimal('10000.00'),
        },
      ]);

      await expect(
        service.createReturn(
          {
            invoiceId: 'inv-1',
            customerId: 'cust-1',
            reason: ReturnReason.DEFECTIVE,
            items: [{ invoiceItemId: 'item-1', returnAmount: 1000 }],
          },
          'user-1',
        ),
      ).rejects.toThrow('Invoice must be ACTIVE');
    });

    it('should reject when invoice is superseded by an updated version', async () => {
      mockPrisma.$queryRaw.mockResolvedValueOnce([
        {
          id: 'inv-v1',
          customerId: 'cust-1',
          invoiceNumber: 'INV-100',
          status: 'ACTIVE',
          isCurrent: false,
          netAmount: new Prisma.Decimal('10000.00'),
        },
      ]);

      await expect(
        service.createReturn(
          {
            invoiceId: 'inv-v1',
            customerId: 'cust-1',
            reason: ReturnReason.DEFECTIVE,
            items: [{ invoiceItemId: 'item-1', returnAmount: 1000 }],
          },
          'user-1',
        ),
      ).rejects.toThrow('Cannot record return on a superseded invoice version');
    });

    it('should reject when duplicate items are provided in payload', async () => {
      mockPrisma.$queryRaw.mockResolvedValueOnce([
        {
          id: 'inv-1',
          customerId: 'cust-1',
          invoiceNumber: 'INV-100',
          status: 'ACTIVE',
          isCurrent: true,
          netAmount: new Prisma.Decimal('10000.00'),
        },
      ]);
      mockPrisma.customer.findUnique.mockResolvedValueOnce({ id: 'cust-1', name: 'Ramesh' });
      mockPrisma.salesInvoiceItem.findMany.mockResolvedValueOnce([
        { id: 'item-1', description: 'Gold Ring', totalItemAmount: new Prisma.Decimal('5000.00') },
      ]);
      mockPrisma.return.findMany.mockResolvedValueOnce([]);

      await expect(
        service.createReturn(
          {
            invoiceId: 'inv-1',
            customerId: 'cust-1',
            reason: ReturnReason.DEFECTIVE,
            items: [
              { invoiceItemId: 'item-1', returnAmount: 2500 },
              { invoiceItemId: 'item-1', returnAmount: 2500 },
            ],
          },
          'user-1',
        ),
      ).rejects.toThrow('Duplicate item "item-1" specified in return payload');
    });

    it('should reject when item has already been returned in an ACTIVE return', async () => {
      mockPrisma.$queryRaw.mockResolvedValueOnce([
        {
          id: 'inv-1',
          customerId: 'cust-1',
          invoiceNumber: 'INV-100',
          status: 'ACTIVE',
          isCurrent: true,
          netAmount: new Prisma.Decimal('10000.00'),
        },
      ]);
      mockPrisma.customer.findUnique.mockResolvedValueOnce({ id: 'cust-1', name: 'Ramesh' });
      mockPrisma.salesInvoiceItem.findMany.mockResolvedValueOnce([
        { id: 'item-1', description: 'Gold Ring', totalItemAmount: new Prisma.Decimal('5000.00') },
      ]);
      // Previous return already returned item-1
      mockPrisma.return.findMany.mockResolvedValueOnce([
        {
          id: 'ret-old',
          status: ReturnStatus.ACTIVE,
          items: [{ invoiceItemId: 'item-1', returnAmount: new Prisma.Decimal('5000.00') }],
        },
      ]);

      await expect(
        service.createReturn(
          {
            invoiceId: 'inv-1',
            customerId: 'cust-1',
            reason: ReturnReason.CHANGED_MIND,
            items: [{ invoiceItemId: 'item-1', returnAmount: 5000 }],
          },
          'user-1',
        ),
      ).rejects.toThrow('has already been returned and cannot be returned again');
    });

    it('should reject when requested return amount exceeds item eligible value', async () => {
      mockPrisma.$queryRaw.mockResolvedValueOnce([
        {
          id: 'inv-1',
          customerId: 'cust-1',
          invoiceNumber: 'INV-100',
          status: 'ACTIVE',
          isCurrent: true,
          netAmount: new Prisma.Decimal('10000.00'),
        },
      ]);
      mockPrisma.customer.findUnique.mockResolvedValueOnce({ id: 'cust-1', name: 'Ramesh' });
      mockPrisma.salesInvoiceItem.findMany.mockResolvedValueOnce([
        { id: 'item-1', description: 'Gold Ring', totalItemAmount: new Prisma.Decimal('5000.00') },
      ]);
      mockPrisma.return.findMany.mockResolvedValueOnce([]);

      await expect(
        service.createReturn(
          {
            invoiceId: 'inv-1',
            customerId: 'cust-1',
            reason: ReturnReason.DEFECTIVE,
            items: [{ invoiceItemId: 'item-1', returnAmount: 6000 }], // Item is only ₹5000
          },
          'user-1',
        ),
      ).rejects.toThrow('exceeds remaining returnable item value');
    });
  });

  describe('createReturn Success & Concurrency', () => {
    it('should successfully create return with exact sum, RET-YYYY-NNNN sequence, and CREDIT ledger entry', async () => {
      const mockInvoice = {
        id: 'inv-1',
        customerId: 'cust-1',
        invoiceNumber: 'INV-100',
        status: 'ACTIVE',
        isCurrent: true,
        netAmount: new Prisma.Decimal('15000.00'),
      };
      mockPrisma.$queryRaw.mockResolvedValueOnce([mockInvoice]); // Lock query
      mockPrisma.customer.findUnique.mockResolvedValueOnce({ id: 'cust-1', name: 'Ramesh Patel' });

      mockPrisma.salesInvoiceItem.findMany.mockResolvedValueOnce([
        { id: 'item-1', description: 'Gold Ring 22k', totalItemAmount: new Prisma.Decimal('9000.00') },
        { id: 'item-2', description: 'Gold Chain 22k', totalItemAmount: new Prisma.Decimal('6000.00') },
      ]);
      mockPrisma.return.findMany.mockResolvedValueOnce([]); // No previous returns

      mockPrisma.$executeRaw.mockResolvedValueOnce(1); // sequence upsert
      mockPrisma.$queryRaw.mockResolvedValueOnce([{ lastNumber: 1 }]); // sequence increment query

      const createdReturnRecord = {
        id: 'ret-1',
        returnNumber: 'RET-2026-0001',
        returnDate: new Date('2026-03-25T10:00:00Z'),
        invoiceId: 'inv-1',
        customerId: 'cust-1',
        returnAmount: new Prisma.Decimal('15000.00'),
        reason: ReturnReason.DEFECTIVE,
        remarks: 'Physical defect in lock',
        status: ReturnStatus.ACTIVE,
        createdById: 'user-1',
        createdAt: new Date('2026-03-25T10:00:00Z'),
        items: [
          {
            id: 'ri-1',
            returnId: 'ret-1',
            invoiceItemId: 'item-1',
            description: 'Gold Ring 22k',
            returnWeight: new Prisma.Decimal('4.500'),
            returnAmount: new Prisma.Decimal('9000.00'),
            condition: 'INTACT',
            reason: null,
            createdAt: new Date(),
          },
          {
            id: 'ri-2',
            returnId: 'ret-1',
            invoiceItemId: 'item-2',
            description: 'Gold Chain 22k',
            returnWeight: new Prisma.Decimal('3.200'),
            returnAmount: new Prisma.Decimal('6000.00'),
            condition: 'INTACT',
            reason: null,
            createdAt: new Date(),
          },
        ],
        customer: { name: 'Ramesh Patel' },
        invoice: { invoiceNumber: 'INV-100' },
        createdBy: { name: 'Staff User' },
      };

      mockPrisma.return.create.mockResolvedValueOnce(createdReturnRecord);
      mockPrisma.returnItem.create.mockResolvedValue({});
      mockPrisma.return.findUnique.mockResolvedValueOnce(createdReturnRecord);

      const result = await service.createReturn(
        {
          invoiceId: 'inv-1',
          customerId: 'cust-1',
          returnDate: '2026-03-25T10:00:00Z',
          reason: ReturnReason.DEFECTIVE,
          remarks: 'Physical defect in lock',
          items: [
            { invoiceItemId: 'item-1', returnAmount: 9000, returnWeight: 4.5 },
            { invoiceItemId: 'item-2', returnAmount: 6000, returnWeight: 3.2 },
          ],
        },
        'user-1',
      );

      expect(result.returnNumber).toBe('RET-2026-0001');
      expect(result.returnAmount).toBe(15000);
      expect(result.items).toHaveLength(2);

      // Verify ledgerService.recordReturn was called with exact credit amount and referenceReturnId
      expect(mockLedgerService.recordReturn).toHaveBeenCalledWith(
        expect.objectContaining({
          customerId: 'cust-1',
          amount: new Prisma.Decimal('15000.00'),
          invoiceId: 'inv-1',
          referenceReturnId: 'ret-1',
          remarks: expect.stringContaining('Return #RET-2026-0001: DEFECTIVE'),
        }),
        mockPrisma, // within transaction
      );
    });

    it('should prove returnWeight does not alter financial calculation', async () => {
      const mockInvoice = {
        id: 'inv-1',
        customerId: 'cust-1',
        invoiceNumber: 'INV-100',
        status: 'ACTIVE',
        isCurrent: true,
        netAmount: new Prisma.Decimal('5000.00'),
      };
      mockPrisma.$queryRaw.mockResolvedValueOnce([mockInvoice]);
      mockPrisma.customer.findUnique.mockResolvedValueOnce({ id: 'cust-1', name: 'Ramesh' });
      mockPrisma.salesInvoiceItem.findMany.mockResolvedValueOnce([
        { id: 'item-1', description: 'Gold Ring', totalItemAmount: new Prisma.Decimal('5000.00') },
      ]);
      mockPrisma.return.findMany.mockResolvedValueOnce([]);

      mockPrisma.$executeRaw.mockResolvedValueOnce(1);
      mockPrisma.$queryRaw.mockResolvedValueOnce([{ lastNumber: 2 }]);

      const createdReturn = {
        id: 'ret-2',
        returnNumber: 'RET-2026-0002',
        returnDate: new Date(),
        invoiceId: 'inv-1',
        customerId: 'cust-1',
        returnAmount: new Prisma.Decimal('5000.00'),
        reason: ReturnReason.SIZE_FIT,
        status: ReturnStatus.ACTIVE,
        createdById: 'user-1',
        createdAt: new Date(),
        items: [
          {
            id: 'ri-1',
            invoiceItemId: 'item-1',
            description: 'Gold Ring',
            returnWeight: new Prisma.Decimal('999.000'), // Large arbitrary weight
            returnAmount: new Prisma.Decimal('5000.00'), // Financial value remains exactly ₹5000
            createdAt: new Date(),
          },
        ],
      };

      mockPrisma.return.create.mockResolvedValueOnce(createdReturn);
      mockPrisma.returnItem.create.mockResolvedValue({});
      mockPrisma.return.findUnique.mockResolvedValueOnce(createdReturn);

      const result = await service.createReturn(
        {
          invoiceId: 'inv-1',
          customerId: 'cust-1',
          reason: ReturnReason.SIZE_FIT,
          items: [{ invoiceItemId: 'item-1', returnAmount: 5000, returnWeight: 999.0 }],
        },
        'user-1',
      );

      // Financial value must remain strictly 5000 regardless of weight
      expect(result.returnAmount).toBe(5000);
      expect(result.items![0].returnWeight).toBe(999);
      expect(mockLedgerService.recordReturn).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: new Prisma.Decimal('5000.00'),
        }),
        mockPrisma,
      );
    });
  });

  describe('getInvoiceReturnable', () => {
    it('should correctly report returnable items and eligibility for an active invoice', async () => {
      mockPrisma.salesInvoice.findUnique.mockResolvedValueOnce({
        id: 'inv-1',
        invoiceNumber: 'INV-100',
        invoiceDate: new Date('2026-03-01T00:00:00Z'),
        customerId: 'cust-1',
        customerName: 'Suresh Kumar',
        customerPhone: '9876543210',
        netAmount: new Prisma.Decimal('20000.00'),
        isCurrent: true,
        status: 'ACTIVE',
        version: 1,
        items: [
          {
            id: 'item-A',
            categoryId: 'cat-1',
            description: 'Gold Ring 22k',
            grossWeight: new Prisma.Decimal('5.000'),
            netWeight: new Prisma.Decimal('4.800'),
            totalItemAmount: new Prisma.Decimal('12000.00'),
          },
          {
            id: 'item-B',
            categoryId: 'cat-1',
            description: 'Gold Pendant 22k',
            grossWeight: new Prisma.Decimal('3.500'),
            netWeight: new Prisma.Decimal('3.500'),
            totalItemAmount: new Prisma.Decimal('8000.00'),
          },
        ],
        returns: [
          {
            id: 'ret-1',
            status: ReturnStatus.ACTIVE,
            items: [
              {
                invoiceItemId: 'item-A',
                returnAmount: new Prisma.Decimal('12000.00'),
              },
            ],
          },
        ],
      });

      const result = await service.getInvoiceReturnable('inv-1');

      expect(result.invoiceNumber).toBe('INV-100');
      expect(result.invoiceNetAmount).toBe(20000);
      expect(result.totalAlreadyReturned).toBe(12000);
      expect(result.remainingReturnableAmount).toBe(8000);
      expect(result.isEligibleForReturn).toBe(true);

      // Item A has been returned
      expect(result.items[0].hasBeenReturned).toBe(true);
      expect(result.items[0].alreadyReturnedAmount).toBe(12000);
      expect(result.items[0].remainingReturnableAmount).toBe(0);

      // Item B has NOT been returned
      expect(result.items[1].hasBeenReturned).toBe(false);
      expect(result.items[1].alreadyReturnedAmount).toBe(0);
      expect(result.items[1].remainingReturnableAmount).toBe(8000);
    });

    it('should mark invoice ineligible when status is INVALIDATED', async () => {
      mockPrisma.salesInvoice.findUnique.mockResolvedValueOnce({
        id: 'inv-inv',
        invoiceNumber: 'INV-999',
        invoiceDate: new Date(),
        customerId: 'cust-1',
        customerName: 'Test',
        netAmount: new Prisma.Decimal('5000.00'),
        isCurrent: true,
        status: 'INVALIDATED',
        version: 1,
        items: [],
        returns: [],
      });

      const result = await service.getInvoiceReturnable('inv-inv');
      expect(result.isEligibleForReturn).toBe(false);
      expect(result.ineligibilityReason).toContain('INVALIDATED');
    });

    it('should mark invoice ineligible when isCurrent is false (superseded)', async () => {
      mockPrisma.salesInvoice.findUnique.mockResolvedValueOnce({
        id: 'inv-v1',
        invoiceNumber: 'INV-100',
        invoiceDate: new Date(),
        customerId: 'cust-1',
        customerName: 'Test',
        netAmount: new Prisma.Decimal('5000.00'),
        isCurrent: false,
        status: 'ACTIVE',
        version: 1,
        items: [],
        returns: [],
      });

      const result = await service.getInvoiceReturnable('inv-v1');
      expect(result.isEligibleForReturn).toBe(false);
      expect(result.ineligibilityReason).toContain('superseded');
    });
  });
});
