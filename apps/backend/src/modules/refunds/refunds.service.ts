import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { Prisma } from '@prisma/client';
import {
  ProcessRefundInput,
  SettleCustomerCreditInput,
  RefundDto,
  ReturnSettlementDto,
  ReturnSettlementStatus,
  RefundPaymentMethod,
  ReturnStatus,
  PaginatedResponse,
} from '@jewellery-erp/shared';

@Injectable()
export class RefundsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledgerService: LedgerService,
  ) {}

  /**
   * Helper to convert to Prisma Decimal
   */
  private toDecimal(val: number | string | Prisma.Decimal): Prisma.Decimal {
    if (val instanceof Prisma.Decimal) return val;
    return new Prisma.Decimal(val.toString());
  }

  /**
   * Concurrency-safe sequential refund number generation (REF-YYYY-NNNN).
   */
  private async generateRefundNumber(tx: Prisma.TransactionClient): Promise<string> {
    const currentYear = new Date().getFullYear();

    const seq = await tx.refundSequence.upsert({
      where: { year: currentYear },
      update: { lastNumber: { increment: 1 } },
      create: { year: currentYear, lastNumber: 1 },
    });

    const padded = String(seq.lastNumber).padStart(4, '0');
    return `REF-${currentYear}-${padded}`;
  }

  /**
   * Process a monetary refund for an active return.
   * Mutually exclusive with customer credit settlement.
   * Full settlement only: refunds the exact return amount.
   * Creates Refund record and creates a REFUND DEBIT ledger entry on customer account.
   */
  async processRefund(
    returnId: string,
    input: ProcessRefundInput,
    adminUserId: string,
  ): Promise<RefundDto> {
    return this.prisma.$transaction(async (tx) => {
      // 1. Acquire row lock on Return to serialize concurrent settlement attempts
      const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "Return" WHERE id = ${returnId} FOR UPDATE
      `;
      if (!lockedRows || lockedRows.length === 0) {
        throw new NotFoundException(`Return with ID "${returnId}" not found`);
      }

      // 2. Fetch full return with relations
      const ret = await tx.return.findUnique({
        where: { id: returnId },
        include: {
          items: true,
          customer: true,
          invoice: true,
          refund: true,
        },
      });

      if (!ret) {
        throw new NotFoundException(`Return with ID "${returnId}" not found`);
      }

      // 3. Validation: Return status must be ACTIVE
      if (ret.status !== ReturnStatus.ACTIVE) {
        throw new BadRequestException(
          `Cannot process refund for a return with status "${ret.status}". Only ACTIVE returns can be settled.`,
        );
      }

      // 4. Validation: Mutual exclusivity and settlement status
      if (ret.settlementStatus === ReturnSettlementStatus.REFUNDED) {
        throw new BadRequestException(
          `Return #${ret.returnNumber} has already been refunded (Refund #${ret.refund?.refundNumber || ''}). Returns can only be settled once.`,
        );
      }

      if (ret.settlementStatus === ReturnSettlementStatus.CREDITED) {
        throw new BadRequestException(
          `Return #${ret.returnNumber} has already been settled as CUSTOMER CREDIT. Settlement choices (Refund vs Customer Credit) are mutually exclusive.`,
        );
      }

      // 5. Validation: Full settlement amount
      const returnAmountDec = new Prisma.Decimal(ret.returnAmount);
      if (input.amount !== undefined && input.amount !== null) {
        const inputAmountDec = this.toDecimal(input.amount);
        if (!inputAmountDec.equals(returnAmountDec)) {
          throw new BadRequestException(
            `Refund amount (${inputAmountDec.toFixed(2)}) must exactly equal the full return amount (${returnAmountDec.toFixed(2)}). Partial refunds are not supported in MVP.`,
          );
        }
      }

      // 6. Validation: Payment method
      const validPaymentMethods = Object.values(RefundPaymentMethod) as string[];
      if (!validPaymentMethods.includes(input.paymentMethod)) {
        throw new BadRequestException(
          `Invalid payment method "${input.paymentMethod}". Allowed methods: ${validPaymentMethods.join(', ')}`,
        );
      }

      // 7. Generate sequential refund number
      const refundNumber = await this.generateRefundNumber(tx);
      const refundDate = input.refundDate ? new Date(input.refundDate) : new Date();

      // 8. Create Refund entity
      const refund = await tx.refund.create({
        data: {
          refundNumber,
          refundDate,
          returnId: ret.id,
          invoiceId: ret.invoiceId,
          customerId: ret.customerId,
          amount: returnAmountDec,
          paymentMethod: input.paymentMethod,
          referenceNo: input.referenceNo ? input.referenceNo.trim() : null,
          remarks: input.remarks ? input.remarks.trim() : null,
          createdById: adminUserId,
        },
        include: {
          createdBy: true,
          return: true,
          invoice: true,
          customer: true,
        },
      });

      // 9. Update Return settlement state (CRITICAL: preserve ret.remarks untouched!)
      await tx.return.update({
        where: { id: ret.id },
        data: {
          settlementStatus: ReturnSettlementStatus.REFUNDED,
          settledAt: new Date(),
          settledById: adminUserId,
        },
      });

      // 10. Record REFUND ledger entry (DEBIT) on customer account
      await this.ledgerService.recordRefund(
        {
          customerId: ret.customerId,
          amount: returnAmountDec,
          invoiceId: ret.invoiceId,
          referenceReturnId: ret.id,
          referenceRefundId: refund.id,
          remarks: `Refund #${refund.refundNumber} for Return #${ret.returnNumber} (${input.paymentMethod})`,
          metadata: {
            refundNumber: refund.refundNumber,
            returnNumber: ret.returnNumber,
            invoiceNumber: ret.invoice?.invoiceNumber,
            paymentMethod: input.paymentMethod,
            referenceNo: input.referenceNo || null,
          },
          date: refundDate,
        },
        tx,
      );

      return this.mapRefundDto(refund);
    });
  }

  /**
   * Settle an active return as CUSTOMER CREDIT.
   * Mutually exclusive with monetary refund.
   * CRITICAL FINANCIAL RULE:
   * Does NOT create a second CUSTOMER_CREDIT ledger entry.
   * The Phase 4.3 RETURN CREDIT already reduced the customer's receivable balance.
   * Sets Return.settlementStatus = 'CREDITED', records audit timestamps and optional settlementRemarks.
   * Preserves Return.remarks unchanged.
   */
  async settleAsCustomerCredit(
    returnId: string,
    input: SettleCustomerCreditInput,
    adminUserId: string,
  ): Promise<ReturnSettlementDto> {
    return this.prisma.$transaction(async (tx) => {
      // 1. Acquire row lock on Return
      const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "Return" WHERE id = ${returnId} FOR UPDATE
      `;
      if (!lockedRows || lockedRows.length === 0) {
        throw new NotFoundException(`Return with ID "${returnId}" not found`);
      }

      // 2. Fetch full return
      const ret = await tx.return.findUnique({
        where: { id: returnId },
        include: {
          customer: true,
          invoice: true,
          refund: true,
        },
      });

      if (!ret) {
        throw new NotFoundException(`Return with ID "${returnId}" not found`);
      }

      // 3. Validation: Return status must be ACTIVE
      if (ret.status !== ReturnStatus.ACTIVE) {
        throw new BadRequestException(
          `Cannot settle return with status "${ret.status}". Only ACTIVE returns can be settled.`,
        );
      }

      // 4. Validation: Mutual exclusivity and settlement status
      if (ret.settlementStatus === ReturnSettlementStatus.CREDITED) {
        throw new BadRequestException(
          `Return #${ret.returnNumber} is already settled as CUSTOMER CREDIT.`,
        );
      }

      if (ret.settlementStatus === ReturnSettlementStatus.REFUNDED) {
        throw new BadRequestException(
          `Return #${ret.returnNumber} has already been settled as a monetary REFUND (Refund #${ret.refund?.refundNumber || ''}). Settlement choices are mutually exclusive.`,
        );
      }

      // 5. Update Return settlement state (CRITICAL: preserve ret.remarks, store settlementRemarks separately)
      const settledAt = new Date();
      const settlementRemarks = input.remarks ? input.remarks.trim() : null;

      const updated = await tx.return.update({
        where: { id: ret.id },
        data: {
          settlementStatus: ReturnSettlementStatus.CREDITED,
          settledAt,
          settledById: adminUserId,
          settlementRemarks,
        },
        include: {
          customer: true,
          invoice: true,
          settledBy: true,
        },
      });

      return {
        returnId: updated.id,
        returnNumber: updated.returnNumber,
        returnAmount: Number(updated.returnAmount),
        settlementStatus: ReturnSettlementStatus.CREDITED,
        settledAt: settledAt.toISOString(),
        settledById: adminUserId,
        settledByName: updated.settledBy?.name,
        settlementRemarks,
        refund: null,
      };
    });
  }

  /**
   * Get settlement details for a return.
   */
  async getReturnSettlement(returnId: string): Promise<ReturnSettlementDto> {
    const ret = await this.prisma.return.findUnique({
      where: { id: returnId },
      include: {
        customer: true,
        invoice: true,
        settledBy: true,
        refund: {
          include: {
            createdBy: true,
          },
        },
      },
    });

    if (!ret) {
      throw new NotFoundException(`Return with ID "${returnId}" not found`);
    }

    return {
      returnId: ret.id,
      returnNumber: ret.returnNumber,
      returnAmount: Number(ret.returnAmount),
      settlementStatus: ret.settlementStatus,
      settledAt: ret.settledAt instanceof Date ? ret.settledAt.toISOString() : (ret.settledAt || null),
      settledById: ret.settledById || null,
      settledByName: ret.settledBy?.name || null,
      settlementRemarks: ret.settlementRemarks || null,
      refund: ret.refund ? this.mapRefundDto(ret.refund) : null,
    };
  }

  /**
   * Get single refund by ID.
   */
  async getRefundById(id: string): Promise<RefundDto> {
    const refund = await this.prisma.refund.findUnique({
      where: { id },
      include: {
        return: true,
        invoice: true,
        customer: true,
        createdBy: true,
      },
    });

    if (!refund) {
      throw new NotFoundException(`Refund with ID "${id}" not found`);
    }

    return this.mapRefundDto(refund);
  }

  /**
   * Get paginated refunds list with filters.
   */
  async getRefunds(params: {
    page?: number;
    limit?: number;
    customerId?: string;
    invoiceId?: string;
    returnId?: string;
    paymentMethod?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
  }): Promise<PaginatedResponse<RefundDto>> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.RefundWhereInput = {};

    if (params.customerId) {
      where.customerId = params.customerId;
    }

    if (params.invoiceId) {
      where.invoiceId = params.invoiceId;
    }

    if (params.returnId) {
      where.returnId = params.returnId;
    }

    if (params.paymentMethod) {
      where.paymentMethod = params.paymentMethod as any;
    }

    if (params.startDate || params.endDate) {
      where.refundDate = {};
      if (params.startDate) where.refundDate.gte = new Date(params.startDate);
      if (params.endDate) where.refundDate.lte = new Date(params.endDate + 'T23:59:59.999Z');
    }

    if (params.search && params.search.trim()) {
      const q = params.search.trim();
      where.OR = [
        { refundNumber: { contains: q, mode: 'insensitive' } },
        { referenceNo: { contains: q, mode: 'insensitive' } },
        { remarks: { contains: q, mode: 'insensitive' } },
        { return: { returnNumber: { contains: q, mode: 'insensitive' } } },
        { invoice: { invoiceNumber: { contains: q, mode: 'insensitive' } } },
        { customer: { name: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.refund.count({ where }),
      this.prisma.refund.findMany({
        where,
        skip,
        take: limit,
        orderBy: { refundDate: 'desc' },
        include: {
          return: true,
          invoice: true,
          customer: true,
          createdBy: true,
        },
      }),
    ]);

    return {
      items: items.map((r) => this.mapRefundDto(r)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Helper to map Refund entity to RefundDto
   */
  private mapRefundDto(refund: any): RefundDto {
    return {
      id: refund.id,
      refundNumber: refund.refundNumber,
      refundDate: refund.refundDate instanceof Date ? refund.refundDate.toISOString() : refund.refundDate,
      returnId: refund.returnId,
      returnNumber: refund.return?.returnNumber,
      invoiceId: refund.invoiceId,
      invoiceNumber: refund.invoice?.invoiceNumber,
      customerId: refund.customerId,
      customerName: refund.customer?.name,
      amount: Number(refund.amount),
      paymentMethod: refund.paymentMethod,
      referenceNo: refund.referenceNo || null,
      remarks: refund.remarks || null,
      createdById: refund.createdById,
      createdByName: refund.createdBy?.name || null,
      createdAt: refund.createdAt instanceof Date ? refund.createdAt.toISOString() : refund.createdAt,
    };
  }
}
