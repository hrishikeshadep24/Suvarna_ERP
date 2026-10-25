import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import {
  CreateFollowUpInput,
  CustomerFollowUpDto,
  ReactivationCampaignMetricsDto,
  PaginatedResponse,
} from '@jewellery-erp/shared';
import { roundCurrency } from '../analytics/analytics.calculator';

@Injectable()
export class RetentionService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Record a customer follow-up outreach
   */
  async createFollowUp(
    dto: CreateFollowUpInput,
    userId: string,
  ): Promise<CustomerFollowUpDto> {
    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId },
    });
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${dto.customerId} not found`);
    }

    if (dto.resultingInvoiceId) {
      const invoice = await this.prisma.salesInvoice.findUnique({
        where: { id: dto.resultingInvoiceId },
      });
      if (!invoice) {
        throw new NotFoundException(`Sales invoice with ID ${dto.resultingInvoiceId} not found`);
      }
    }

    const contactDate = dto.contactDate ? new Date(dto.contactDate) : new Date();

    // D4: Prevent duplicate customer follow-ups via rapid submissions (60-second debounce)
    const duplicateWindowStart = new Date(Date.now() - 60000);
    const existingDuplicate = this.prisma.customerFollowUp?.findFirst
      ? await this.prisma.customerFollowUp.findFirst({
          where: {
            customerId: dto.customerId,
            channel: dto.channel || 'PHONE_CALL',
            status: dto.status || 'CONTACTED',
            createdAt: {
              gte: duplicateWindowStart,
            },
          },
          include: {
            customer: { select: { id: true, name: true } },
            recordedBy: { select: { id: true, name: true } },
            resultingInvoice: { select: { id: true, invoiceNumber: true } },
          },
          orderBy: { createdAt: 'desc' },
        })
      : null;

    if (existingDuplicate) {
      return {
        id: existingDuplicate.id,
        customerId: existingDuplicate.customerId,
        customerName: existingDuplicate.customer.name,
        contactDate: existingDuplicate.contactDate.toISOString(),
        channel: existingDuplicate.channel,
        followUpType: existingDuplicate.followUpType,
        status: existingDuplicate.status,
        remarks: existingDuplicate.remarks,
        recordedById: existingDuplicate.recordedById,
        recordedByName: existingDuplicate.recordedBy.name,
        resultingInvoiceId: existingDuplicate.resultingInvoiceId,
        resultingInvoiceNumber: existingDuplicate.resultingInvoice?.invoiceNumber || null,
        createdAt: existingDuplicate.createdAt.toISOString(),
      };
    }

    const record = await this.prisma.customerFollowUp.create({
      data: {
        customerId: dto.customerId,
        contactDate,
        channel: dto.channel || 'PHONE_CALL',
        followUpType: dto.followUpType || 'LAPSED_REACTIVATION',
        status: dto.status || 'CONTACTED',
        remarks: dto.remarks?.trim() || null,
        recordedById: userId,
        resultingInvoiceId: dto.resultingInvoiceId || null,
      },
      include: {
        customer: { select: { id: true, name: true } },
        recordedBy: { select: { id: true, name: true } },
        resultingInvoice: { select: { id: true, invoiceNumber: true } },
      },
    });

    return {
      id: record.id,
      customerId: record.customerId,
      customerName: record.customer.name,
      contactDate: record.contactDate.toISOString(),
      channel: record.channel,
      followUpType: record.followUpType,
      status: record.status,
      remarks: record.remarks,
      recordedById: record.recordedById,
      recordedByName: record.recordedBy.name,
      resultingInvoiceId: record.resultingInvoiceId,
      resultingInvoiceNumber: record.resultingInvoice?.invoiceNumber || null,
      createdAt: record.createdAt.toISOString(),
    };
  }

  /**
   * Get paginated customer follow-ups
   */
  async getFollowUps(query: {
    customerId?: string;
    status?: string;
    channel?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<CustomerFollowUpDto>> {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.customerId) where.customerId = query.customerId;
    if (query.status) where.status = query.status;
    if (query.channel) where.channel = query.channel;

    if (query.startDate || query.endDate) {
      where.contactDate = {};
      if (query.startDate) where.contactDate.gte = new Date(query.startDate);
      if (query.endDate) where.contactDate.lte = new Date(query.endDate);
    }

    const [total, items] = await Promise.all([
      this.prisma.customerFollowUp.count({ where }),
      this.prisma.customerFollowUp.findMany({
        where,
        skip,
        take: limit,
        orderBy: { contactDate: 'desc' },
        include: {
          customer: { select: { id: true, name: true } },
          recordedBy: { select: { id: true, name: true } },
          resultingInvoice: { select: { id: true, invoiceNumber: true } },
        },
      }),
    ]);

    return {
      items: items.map((f) => ({
        id: f.id,
        customerId: f.customerId,
        customerName: f.customer?.name || null,
        contactDate: f.contactDate.toISOString(),
        channel: f.channel,
        followUpType: f.followUpType,
        status: f.status,
        remarks: f.remarks,
        recordedById: f.recordedById,
        recordedByName: f.recordedBy?.name || null,
        resultingInvoiceId: f.resultingInvoiceId,
        resultingInvoiceNumber: f.resultingInvoice?.invoiceNumber || null,
        createdAt: f.createdAt.toISOString(),
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Measure Reactivation Campaign Performance & Conversion
   */
  async getCampaignPerformance(
    startDate?: string,
    endDate?: string,
  ): Promise<ReactivationCampaignMetricsDto> {
    const where: any = {};
    if (startDate || endDate) {
      where.contactDate = {};
      if (startDate) where.contactDate.gte = new Date(startDate);
      if (endDate) where.contactDate.lte = new Date(endDate);
    }

    const followUps = await this.prisma.customerFollowUp.findMany({
      where,
      include: {
        resultingInvoice: true,
      },
    });

    let totalOutreachCount = followUps.length;
    let contactedCount = 0;
    let interestedCount = 0;
    let notInterestedCount = 0;
    let convertedCount = 0;
    let attributedSalesRevenue = 0;

    const convertedInvoiceIds = new Set<string>();

    for (const f of followUps) {
      if (f.status === 'CONTACTED') contactedCount += 1;
      else if (f.status === 'INTERESTED') interestedCount += 1;
      else if (f.status === 'NOT_INTERESTED') notInterestedCount += 1;
      else if (f.status === 'PURCHASED') convertedCount += 1;

      // Attribution: Check linked invoice or status === 'PURCHASED'
      if (f.resultingInvoice && f.resultingInvoice.status === 'ACTIVE' && f.resultingInvoice.isCurrent) {
        if (!convertedInvoiceIds.has(f.resultingInvoice.id)) {
          convertedInvoiceIds.add(f.resultingInvoice.id);
          attributedSalesRevenue += Number(f.resultingInvoice.netAmount || 0);
          if (f.status !== 'PURCHASED') {
            convertedCount += 1;
          }
        }
      }
    }

    attributedSalesRevenue = roundCurrency(attributedSalesRevenue);
    const conversionRatePercentage =
      totalOutreachCount > 0
        ? roundCurrency((convertedCount / totalOutreachCount) * 100)
        : 0;

    return {
      totalOutreachCount,
      contactedCount,
      interestedCount,
      notInterestedCount,
      convertedCount,
      conversionRatePercentage,
      attributedSalesRevenue,
    };
  }
}
