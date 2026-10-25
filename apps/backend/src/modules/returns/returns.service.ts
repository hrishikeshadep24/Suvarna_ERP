import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { Prisma } from '@prisma/client';
import {
  CreateReturnInput,
  ReturnDto,
  ReturnItemDto,
  InvoiceReturnableDto,
  InvoiceReturnableItemDto,
  ReturnReason,
  ReturnStatus,
  PaginatedResponse,
} from '@jewellery-erp/shared';

@Injectable()
export class ReturnsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledgerService: LedgerService,
  ) {}

  /**
   * Helper to ensure Decimal precision.
   */
  private toDecimal(val: number | string | Prisma.Decimal): Prisma.Decimal {
    if (val instanceof Prisma.Decimal) return val;
    return new Prisma.Decimal(val.toString());
  }

  /**
   * Get return eligibility, remaining returnable amounts, and item breakdown for an invoice.
   * Useful for pre-flight validation and future Returns UI.
   */
  async getInvoiceReturnable(invoiceId: string): Promise<InvoiceReturnableDto> {
    const invoice = await this.prisma.salesInvoice.findUnique({
      where: { id: invoiceId },
      include: {
        items: true,
        customer: true,
        returns: {
          where: { status: ReturnStatus.ACTIVE },
          include: {
            items: true,
          },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Sales invoice with ID "${invoiceId}" not found`);
    }

    // Determine invoice eligibility
    let isEligible = true;
    let ineligibilityReason: string | null = null;

    if (!invoice.customerId) {
      isEligible = false;
      ineligibilityReason = 'Walk-in invoice without registered customer cannot create ledger returns';
    } else if (invoice.status !== 'ACTIVE') {
      isEligible = false;
      ineligibilityReason = `Invoice status is ${invoice.status}; only ACTIVE invoices can be returned`;
    } else if (!invoice.isCurrent) {
      isEligible = false;
      ineligibilityReason = 'Invoice version is superseded by an updated version. Returns must be processed on current version';
    }

    // Calculate item-level returns
    const returnedItemsMap = new Map<string, Prisma.Decimal>();
    for (const ret of invoice.returns) {
      for (const retItem of ret.items) {
        const prev = returnedItemsMap.get(retItem.invoiceItemId) || new Prisma.Decimal(0);
        returnedItemsMap.set(retItem.invoiceItemId, prev.plus(retItem.returnAmount));
      }
    }

    let totalAlreadyReturned = new Prisma.Decimal(0);

    const items: InvoiceReturnableItemDto[] = invoice.items.map((item) => {
      const alreadyReturned = returnedItemsMap.get(item.id) || new Prisma.Decimal(0);
      totalAlreadyReturned = totalAlreadyReturned.plus(alreadyReturned);

      const itemTotalDec = new Prisma.Decimal(item.totalItemAmount);
      const remaining = itemTotalDec.minus(alreadyReturned);
      const remainingNum = remaining.isNegative() ? 0 : Number(remaining);
      const hasBeenReturned = alreadyReturned.greaterThan(0);

      return {
        invoiceItemId: item.id,
        categoryId: item.categoryId,
        description: item.description,
        grossWeight: Number(item.grossWeight),
        netWeight: Number(item.netWeight),
        totalItemAmount: Number(item.totalItemAmount),
        alreadyReturnedAmount: Number(alreadyReturned),
        remainingReturnableAmount: remainingNum,
        hasBeenReturned,
      };
    });

    const invoiceNetDec = new Prisma.Decimal(invoice.netAmount);
    const invoiceRemaining = invoiceNetDec.minus(totalAlreadyReturned);
    const invoiceRemainingNum = invoiceRemaining.isNegative() ? 0 : Number(invoiceRemaining);

    if (isEligible && invoiceRemainingNum <= 0) {
      isEligible = false;
      ineligibilityReason = 'Invoice has been fully returned';
    }

    return {
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      invoiceDate: invoice.invoiceDate.toISOString(),
      customerId: invoice.customerId,
      customerName: invoice.customerName,
      customerPhone: invoice.customerPhone,
      invoiceNetAmount: Number(invoice.netAmount),
      totalAlreadyReturned: Number(totalAlreadyReturned),
      remainingReturnableAmount: invoiceRemainingNum,
      isEligibleForReturn: isEligible,
      ineligibilityReason,
      isCurrent: invoice.isCurrent,
      status: invoice.status,
      version: invoice.version,
      items,
    };
  }

  /**
   * Create a new Return against an active invoice.
   * Atomically executes in a PostgreSQL transaction:
   * 1. Concurrency locks invoice row (SELECT FOR UPDATE)
   * 2. Authoritative item-level validation
   * 3. Concurrency-safe unique return number generation (RET-YYYY-NNNN)
   * 4. Creation of Return and ReturnItem records
   * 5. Creation of CREDIT CustomerLedgerEntry
   * 6. Recalculation of Customer.currentBalance
   */
  async createReturn(
    input: CreateReturnInput,
    userId: string,
  ): Promise<ReturnDto> {
    // Basic DTO / input sanity checks
    if (!input.items || input.items.length === 0) {
      throw new BadRequestException('At least one return item must be provided');
    }

    const validReasons = Object.values(ReturnReason) as string[];
    if (!input.reason || !validReasons.includes(input.reason)) {
      throw new BadRequestException(
        `Invalid return reason. Must be one of: ${validReasons.join(', ')}`,
      );
    }

    // Verify all item return amounts are strictly positive
    for (const item of input.items) {
      const amountDec = this.toDecimal(item.returnAmount);
      if (amountDec.lessThanOrEqualTo(0)) {
        throw new BadRequestException(
          `Return amount for item "${item.invoiceItemId}" must be greater than zero`,
        );
      }
    }

    // Execute atomic PostgreSQL transaction
    return this.prisma.$transaction(async (tx) => {
      // 1. Lock invoice row in PostgreSQL for concurrency protection
      const lockedInvoices = await tx.$queryRaw<any[]>`
        SELECT id, "customerId", "invoiceNumber", "status", "isCurrent", "netAmount"
        FROM "SalesInvoice"
        WHERE id = ${input.invoiceId}
        FOR UPDATE
      `;

      if (!lockedInvoices || lockedInvoices.length === 0) {
        throw new NotFoundException(`Sales invoice with ID "${input.invoiceId}" not found`);
      }

      const invoice = lockedInvoices[0];

      // 2. Validate invoice prerequisites
      if (!invoice.customerId) {
        throw new BadRequestException(
          'Returns require a valid customer account. Walk-in invoices cannot create financial ledger returns.',
        );
      }

      if (invoice.customerId !== input.customerId) {
        throw new BadRequestException(
          'Return customer ID does not match the invoice customer ID.',
        );
      }

      if (invoice.status !== 'ACTIVE') {
        throw new BadRequestException(
          `Cannot record return on invoice with status "${invoice.status}". Invoice must be ACTIVE.`,
        );
      }

      if (!invoice.isCurrent) {
        throw new BadRequestException(
          'Cannot record return on a superseded invoice version. Please use the current active version.',
        );
      }

      // Verify customer exists
      const customer = await tx.customer.findUnique({
        where: { id: input.customerId },
      });
      if (!customer) {
        throw new NotFoundException(`Customer with ID "${input.customerId}" not found`);
      }

      // Fetch all invoice items
      const dbInvoiceItems = await tx.salesInvoiceItem.findMany({
        where: { invoiceId: input.invoiceId },
      });
      const dbItemMap = new Map(dbInvoiceItems.map((item) => [item.id, item]));

      // Fetch existing ACTIVE returns and their return items for this invoice
      const existingReturns = await tx.return.findMany({
        where: { invoiceId: input.invoiceId, status: ReturnStatus.ACTIVE },
        include: { items: true },
      });

      // Item-level check: A SalesInvoiceItem may be returned only ONCE.
      const alreadyReturnedItemIds = new Set<string>();
      const itemAlreadyReturnedAmountMap = new Map<string, Prisma.Decimal>();

      for (const ret of existingReturns) {
        for (const rItem of ret.items) {
          alreadyReturnedItemIds.add(rItem.invoiceItemId);
          const currentVal =
            itemAlreadyReturnedAmountMap.get(rItem.invoiceItemId) || new Prisma.Decimal(0);
          itemAlreadyReturnedAmountMap.set(
            rItem.invoiceItemId,
            currentVal.plus(rItem.returnAmount),
          );
        }
      }

      // Validate each requested ReturnItem
      let calculatedTotalReturnAmount = new Prisma.Decimal(0);
      const requestedItemIds = new Set<string>();

      for (const itemInput of input.items) {
        // Prevent duplicate items in the same request payload
        if (requestedItemIds.has(itemInput.invoiceItemId)) {
          throw new BadRequestException(
            `Duplicate item "${itemInput.invoiceItemId}" specified in return payload`,
          );
        }
        requestedItemIds.add(itemInput.invoiceItemId);

        // Verify item belongs to this invoice
        const originalItem = dbItemMap.get(itemInput.invoiceItemId);
        if (!originalItem) {
          throw new BadRequestException(
            `Item "${itemInput.invoiceItemId}" does not belong to invoice "${invoice.invoiceNumber}"`,
          );
        }

        // Enforce: A SalesInvoiceItem may be returned only ONCE
        if (alreadyReturnedItemIds.has(itemInput.invoiceItemId)) {
          throw new BadRequestException(
            `Invoice item "${originalItem.description}" has already been returned and cannot be returned again.`,
          );
        }

        // Authoritative item-level returnability calculation:
        // remaining returnable value = original eligible invoice-item value - previous active returns
        const originalItemAmountDec = new Prisma.Decimal(originalItem.totalItemAmount);
        const previouslyReturnedDec =
          itemAlreadyReturnedAmountMap.get(itemInput.invoiceItemId) || new Prisma.Decimal(0);
        const remainingReturnableDec = originalItemAmountDec.minus(previouslyReturnedDec);

        const requestedItemAmountDec = this.toDecimal(itemInput.returnAmount);

        if (requestedItemAmountDec.greaterThan(remainingReturnableDec)) {
          throw new BadRequestException(
            `Requested return amount ₹${requestedItemAmountDec.toFixed(
              2,
            )} for item "${originalItem.description}" exceeds remaining returnable item value ₹${remainingReturnableDec.toFixed(
              2,
            )}`,
          );
        }

        calculatedTotalReturnAmount = calculatedTotalReturnAmount.plus(requestedItemAmountDec);
      }

      // Enforce: Total return amount equals sum of ReturnItem.returnAmount
      if (calculatedTotalReturnAmount.lessThanOrEqualTo(0)) {
        throw new BadRequestException('Total return amount must be greater than zero');
      }

      // Concurrency-safe unique return number generation: RET-YYYY-NNNN
      const returnDateObj = input.returnDate ? new Date(input.returnDate) : new Date();
      const returnYear = returnDateObj.getFullYear();

      // Ensure sequence row exists for the year
      await tx.$executeRaw`
        INSERT INTO "ReturnSequence" ("year", "lastNumber")
        VALUES (${returnYear}, 0)
        ON CONFLICT ("year") DO NOTHING
      `;

      // Atomically increment and get next sequence number with row lock
      const seqResults = await tx.$queryRaw<{ lastNumber: number }[]>`
        UPDATE "ReturnSequence"
        SET "lastNumber" = "lastNumber" + 1
        WHERE "year" = ${returnYear}
        RETURNING "lastNumber"
      `;

      const seqNumber = seqResults[0].lastNumber;
      const returnNumber = `RET-${returnYear}-${String(seqNumber).padStart(4, '0')}`;

      // Create Return record
      const returnRecord = await tx.return.create({
        data: {
          returnNumber,
          returnDate: returnDateObj,
          invoiceId: input.invoiceId,
          customerId: input.customerId,
          returnAmount: calculatedTotalReturnAmount,
          reason: input.reason,
          remarks: input.remarks || null,
          status: ReturnStatus.ACTIVE,
          createdById: userId,
        },
      });

      // Create ReturnItem records
      for (const itemInput of input.items) {
        const originalItem = dbItemMap.get(itemInput.invoiceItemId)!;
        await tx.returnItem.create({
          data: {
            returnId: returnRecord.id,
            invoiceItemId: itemInput.invoiceItemId,
            description: originalItem.description,
            returnWeight:
              itemInput.returnWeight !== undefined && itemInput.returnWeight !== null
                ? new Prisma.Decimal(itemInput.returnWeight.toString())
                : null,
            returnAmount: this.toDecimal(itemInput.returnAmount),
            condition: itemInput.condition || 'INTACT',
            reason: itemInput.reason || null,
          },
        });

        // If returned item was linked to an inventory item, restore stock and audit movement
        if (tx.inventoryItem && tx.stockMovement && (originalItem as any).inventoryItemId) {
          const invId = (originalItem as any).inventoryItemId;
          const nextStatus =
            itemInput.condition === 'DAMAGED' || itemInput.condition === 'SCRAP'
              ? 'DAMAGED'
              : 'IN_STOCK';

          await tx.inventoryItem.update({
            where: { id: invId },
            data: { status: nextStatus },
          });

          const count = await tx.stockMovement.count();
          const year = new Date().getFullYear();
          const movementNumber = `STK-${year}-${(count + 1).toString().padStart(5, '0')}`;

          await tx.stockMovement.create({
            data: {
              movementNumber,
              movementType: 'CUSTOMER_RETURN_INWARD',
              inventoryItemId: invId,
              quantityChange: 1,
              grossWeightChange:
                itemInput.returnWeight !== undefined && itemInput.returnWeight !== null
                  ? new Prisma.Decimal(itemInput.returnWeight.toString())
                  : originalItem.grossWeight,
              netWeightChange:
                itemInput.returnWeight !== undefined && itemInput.returnWeight !== null
                  ? new Prisma.Decimal(itemInput.returnWeight.toString())
                  : originalItem.netWeight,
              unitCost: (originalItem as any).costOfGoodsSold || 0,
              totalCost: (originalItem as any).costOfGoodsSold || 0,
              referenceType: 'RETURN',
              referenceId: returnRecord.id,
              performedById: userId,
              remarks: `Customer return memo #${returnNumber} (${itemInput.condition || 'INTACT'})`,
            },
          });
        }
      }

      // Create CREDIT CustomerLedgerEntry via LedgerService within the transaction client tx
      // Financial rule: RETURN creates a CREDIT ledger entry on customer account.
      // Do NOT create CUSTOMER_CREDIT or REFUND entries (reserved for Phase 4.4 settlement).
      await this.ledgerService.recordReturn(
        {
          customerId: input.customerId,
          amount: calculatedTotalReturnAmount,
          invoiceId: input.invoiceId,
          referenceReturnId: returnRecord.id,
          remarks: `Return #${returnRecord.returnNumber}: ${input.reason}${
            input.remarks ? ` - ${input.remarks}` : ''
          }`,
          metadata: {
            returnNumber: returnRecord.returnNumber,
            reason: input.reason,
            itemsCount: input.items.length,
          },
          date: returnDateObj,
        },
        tx,
      );

      // Return fully hydrated DTO
      const createdReturn = await tx.return.findUnique({
        where: { id: returnRecord.id },
        include: {
          items: true,
          customer: true,
          invoice: true,
          createdBy: true,
        },
      });

      return this.mapReturnDto(createdReturn!);
    });
  }

  /**
   * Get single return by ID.
   */
  async getReturnById(id: string): Promise<ReturnDto> {
    const ret = await this.prisma.return.findUnique({
      where: { id },
      include: {
        items: true,
        customer: true,
        invoice: true,
        createdBy: true,
        settledBy: true,
        refund: {
          include: {
            createdBy: true,
          },
        },
      },
    });

    if (!ret) {
      throw new NotFoundException(`Return with ID "${id}" not found`);
    }

    return this.mapReturnDto(ret);
  }

  /**
   * Get paginated returns list with filters.
   */
  async getReturns(params: {
    page?: number;
    limit?: number;
    customerId?: string;
    invoiceId?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
  }): Promise<PaginatedResponse<ReturnDto>> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.ReturnWhereInput = {};

    if (params.customerId) {
      where.customerId = params.customerId;
    }

    if (params.invoiceId) {
      where.invoiceId = params.invoiceId;
    }

    if (params.startDate || params.endDate) {
      where.returnDate = {};
      if (params.startDate) where.returnDate.gte = new Date(params.startDate);
      if (params.endDate) where.returnDate.lte = new Date(params.endDate);
    }

    if (params.search && params.search.trim()) {
      const q = params.search.trim();
      where.OR = [
        { returnNumber: { contains: q, mode: 'insensitive' } },
        { invoice: { invoiceNumber: { contains: q, mode: 'insensitive' } } },
        { customer: { name: { contains: q, mode: 'insensitive' } } },
        { remarks: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.return.count({ where }),
      this.prisma.return.findMany({
        where,
        skip,
        take: limit,
        orderBy: { returnDate: 'desc' },
        include: {
          items: true,
          customer: true,
          invoice: true,
          createdBy: true,
          settledBy: true,
          refund: {
            include: {
              createdBy: true,
            },
          },
        },
      }),
    ]);

    return {
      items: items.map((r) => this.mapReturnDto(r)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  private mapReturnDto(ret: any): ReturnDto {
    return {
      id: ret.id,
      returnNumber: ret.returnNumber,
      returnDate: ret.returnDate instanceof Date ? ret.returnDate.toISOString() : ret.returnDate,
      invoiceId: ret.invoiceId,
      invoiceNumber: ret.invoice?.invoiceNumber,
      customerId: ret.customerId,
      customerName: ret.customer?.name,
      returnAmount: Number(ret.returnAmount),
      reason: ret.reason,
      remarks: ret.remarks,
      status: ret.status,
      settlementStatus: ret.settlementStatus,
      settledAt: ret.settledAt instanceof Date ? ret.settledAt.toISOString() : (ret.settledAt || null),
      settledById: ret.settledById || null,
      settledByName: ret.settledBy?.name || null,
      settlementRemarks: ret.settlementRemarks || null,
      refund: ret.refund
        ? {
            id: ret.refund.id,
            refundNumber: ret.refund.refundNumber,
            refundDate: ret.refund.refundDate instanceof Date ? ret.refund.refundDate.toISOString() : ret.refund.refundDate,
            returnId: ret.refund.returnId,
            returnNumber: ret.returnNumber,
            invoiceId: ret.refund.invoiceId,
            invoiceNumber: ret.invoice?.invoiceNumber,
            customerId: ret.refund.customerId,
            customerName: ret.customer?.name,
            amount: Number(ret.refund.amount),
            paymentMethod: ret.refund.paymentMethod,
            referenceNo: ret.refund.referenceNo || null,
            remarks: ret.refund.remarks || null,
            createdById: ret.refund.createdById,
            createdByName: ret.refund.createdBy?.name || null,
            createdAt: ret.refund.createdAt instanceof Date ? ret.refund.createdAt.toISOString() : ret.refund.createdAt,
          }
        : null,
      createdById: ret.createdById,
      createdByName: ret.createdBy?.name,
      createdAt: ret.createdAt instanceof Date ? ret.createdAt.toISOString() : ret.createdAt,
      items: ret.items
        ? ret.items.map((i: any): ReturnItemDto => ({
            id: i.id,
            returnId: i.returnId,
            invoiceItemId: i.invoiceItemId,
            description: i.description,
            returnWeight: i.returnWeight !== null && i.returnWeight !== undefined ? Number(i.returnWeight) : null,
            returnAmount: Number(i.returnAmount),
            condition: i.condition,
            reason: i.reason,
            createdAt: i.createdAt instanceof Date ? i.createdAt.toISOString() : i.createdAt,
          }))
        : [],
    };
  }
}
