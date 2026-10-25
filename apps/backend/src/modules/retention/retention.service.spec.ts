import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RetentionService } from './retention.service';
import { PrismaService } from '../../prisma.service';
import { FollowUpChannel, FollowUpType, FollowUpStatus } from '@jewellery-erp/shared';

describe('RetentionService', () => {
  let service: RetentionService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      customer: {
        findUnique: vi.fn(),
      },
      salesInvoice: {
        findUnique: vi.fn(),
      },
      customerFollowUp: {
        create: vi.fn(),
        count: vi.fn(),
        findMany: vi.fn(),
        findFirst: vi.fn().mockResolvedValue(null),
      },
    };
    service = new RetentionService(prisma as unknown as PrismaService);
  });

  describe('createFollowUp', () => {
    it('creates outreach log successfully and connects to customer', async () => {
      prisma.customer.findUnique.mockResolvedValue({
        id: 'cust-1',
        name: 'Ramesh Patel',
      });

      prisma.customerFollowUp.create.mockResolvedValue({
        id: 'fu-1',
        customerId: 'cust-1',
        contactDate: new Date('2026-10-20'),
        channel: FollowUpChannel.PHONE_CALL,
        followUpType: FollowUpType.LAPSED_REACTIVATION,
        status: FollowUpStatus.INTERESTED,
        remarks: 'Customer interested in Diwali new collection next week',
        recordedById: 'user-staff',
        resultingInvoiceId: null,
        createdAt: new Date('2026-10-20'),
        customer: { id: 'cust-1', name: 'Ramesh Patel' },
        recordedBy: { id: 'user-staff', name: 'Staff User' },
        resultingInvoice: null,
      });

      const result = await service.createFollowUp(
        {
          customerId: 'cust-1',
          channel: FollowUpChannel.PHONE_CALL,
          followUpType: FollowUpType.LAPSED_REACTIVATION,
          status: FollowUpStatus.INTERESTED,
          remarks: 'Customer interested in Diwali new collection next week',
        },
        'user-staff',
      );

      expect(result.id).toBe('fu-1');
      expect(result.customerName).toBe('Ramesh Patel');
      expect(result.status).toBe(FollowUpStatus.INTERESTED);
      expect(prisma.customerFollowUp.create).toHaveBeenCalled();
    });

    it('throws NotFoundException if customer does not exist', async () => {
      prisma.customer.findUnique.mockResolvedValue(null);

      await expect(
        service.createFollowUp(
          {
            customerId: 'cust-unknown',
          },
          'user-staff',
        ),
      ).rejects.toThrow('Customer with ID cust-unknown not found');
    });

    it('returns existing record and avoids duplicate creation on rapid repeat submissions (D4 regression)', async () => {
      prisma.customer.findUnique.mockResolvedValue({
        id: 'cust-1',
        name: 'Ramesh Patel',
      });

      const existingRecord = {
        id: 'fu-existing',
        customerId: 'cust-1',
        contactDate: new Date(),
        channel: FollowUpChannel.PHONE_CALL,
        followUpType: FollowUpType.LAPSED_REACTIVATION,
        status: FollowUpStatus.CONTACTED,
        remarks: 'Called customer',
        recordedById: 'user-staff',
        resultingInvoiceId: null,
        createdAt: new Date(),
        customer: { id: 'cust-1', name: 'Ramesh Patel' },
        recordedBy: { id: 'user-staff', name: 'Staff User' },
        resultingInvoice: null,
      };

      prisma.customerFollowUp.findFirst.mockResolvedValue(existingRecord);

      const result = await service.createFollowUp(
        {
          customerId: 'cust-1',
          channel: FollowUpChannel.PHONE_CALL,
          followUpType: FollowUpType.LAPSED_REACTIVATION,
          status: FollowUpStatus.CONTACTED,
          remarks: 'Called customer again within 60s',
        },
        'user-staff',
      );

      // Should return the existing record without calling create
      expect(result.id).toBe('fu-existing');
      expect(prisma.customerFollowUp.create).not.toHaveBeenCalled();
    });
  });

  describe('getCampaignPerformance', () => {
    it('calculates conversion rate and attributed revenue properly', async () => {
      prisma.customerFollowUp.findMany.mockResolvedValue([
        {
          id: 'fu-1',
          status: FollowUpStatus.PURCHASED,
          resultingInvoice: {
            id: 'inv-101',
            netAmount: 75000,
            status: 'ACTIVE',
            isCurrent: true,
          },
        },
        {
          id: 'fu-2',
          status: FollowUpStatus.CONTACTED,
          resultingInvoice: null,
        },
        {
          id: 'fu-3',
          status: FollowUpStatus.NOT_INTERESTED,
          resultingInvoice: null,
        },
        {
          id: 'fu-4',
          status: FollowUpStatus.INTERESTED,
          resultingInvoice: null,
        },
      ]);

      const metrics = await service.getCampaignPerformance();

      expect(metrics.totalOutreachCount).toBe(4);
      expect(metrics.contactedCount).toBe(1);
      expect(metrics.interestedCount).toBe(1);
      expect(metrics.notInterestedCount).toBe(1);
      expect(metrics.convertedCount).toBe(1);
      expect(metrics.conversionRatePercentage).toBe(25);
      expect(metrics.attributedSalesRevenue).toBe(75000);
    });
  });
});
