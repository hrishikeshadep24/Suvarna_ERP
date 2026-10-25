import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { Prisma } from '@prisma/client';
import { generateCsv } from '../../common/utils/csv.util';
import {
  LedgerEntryType,
  LedgerEntryStatus,
  CustomerLedgerEntryDto,
  CustomerAccountStatementDto,
} from '@jewellery-erp/shared';

@Injectable()
export class LedgerService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Safe conversion to Prisma.Decimal.
   */
  private toDecimal(val: number | string | Prisma.Decimal): Prisma.Decimal {
    if (val instanceof Prisma.Decimal) {
      return val;
    }
    return new Prisma.Decimal(val);
  }

  /**
   * Validate that monetary amounts are strictly positive (> 0) and not negative.
   * Zero amounts are rejected unless an explicit exception is granted.
   */
  private validateAmount(amount: Prisma.Decimal, context: string): void {
    if (amount.isNegative()) {
      throw new BadRequestException(
        `${context}: Transaction amount cannot be negative. Amount must be positive; direction is governed by DEBIT/CREDIT.`,
      );
    }
    if (amount.isZero()) {
      throw new BadRequestException(
        `${context}: Zero-value financial transactions are not permitted.`,
      );
    }
  }

  /**
   * Validate entryType against allowed LedgerEntryType enum values.
   */
  private validateEntryType(entryType: string): LedgerEntryType {
    const validTypes = Object.values(LedgerEntryType) as string[];
    if (!validTypes.includes(entryType)) {
      throw new BadRequestException(
        `Invalid ledger entry type "${entryType}". Valid types: ${validTypes.join(', ')}`,
      );
    }
    return entryType as LedgerEntryType;
  }

  /**
   * Map raw Prisma ledger entry to DTO.
   */
  mapLedgerEntry(entry: any): CustomerLedgerEntryDto {
    return {
      id: entry.id,
      customerId: entry.customerId,
      date: entry.date instanceof Date ? entry.date.toISOString().split('T')[0] : String(entry.date),
      entryType: entry.entryType,
      debitAmount: Number(entry.debitAmount),
      creditAmount: Number(entry.creditAmount),
      runningBalance: Number(entry.runningBalance),
      status: entry.status || LedgerEntryStatus.ACTIVE,
      referenceInvoiceId: entry.referenceInvoiceId || null,
      referencePaymentId: entry.referencePaymentId || null,
      referenceReturnId: entry.referenceReturnId || null,
      referenceRefundId: entry.referenceRefundId || null,
      remarks: entry.remarks || null,
      metadata: entry.metadata || null,
      createdAt: entry.createdAt instanceof Date ? entry.createdAt.toISOString() : String(entry.createdAt),
    };
  }

  /**
   * Recalculate customer balance from active ledger entries in chronological order.
   * This is the single source of truth for financial explainability.
   * Formula: Running Balance = Previous Balance + Debit - Credit
   * Positive = DEBIT (Receivable / customer owes shop)
   * Negative = CREDIT (Advance / shop owes customer)
   */
  async recalculateCustomerBalance(
    customerId: string,
    txClient?: Prisma.TransactionClient,
  ): Promise<Prisma.Decimal> {
    const client = txClient || this.prisma;

    const customer = await client.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer) {
      throw new NotFoundException(`Customer with ID "${customerId}" not found`);
    }

    const entries = await client.customerLedgerEntry.findMany({
      where: { customerId },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    });

    let running = new Prisma.Decimal('0.00');

    for (const entry of entries) {
      if (entry.status === LedgerEntryStatus.ACTIVE) {
        const debit = new Prisma.Decimal(entry.debitAmount);
        const credit = new Prisma.Decimal(entry.creditAmount);
        running = running.plus(debit).minus(credit);

        if (!running.equals(new Prisma.Decimal(entry.runningBalance))) {
          await client.customerLedgerEntry.update({
            where: { id: entry.id },
            data: { runningBalance: running },
          });
        }
      }
    }

    await client.customer.update({
      where: { id: customerId },
      data: { currentBalance: running },
    });

    return running;
  }

  /**
   * Record an Opening Balance ledger entry.
   */
  async recordOpeningBalance(
    params: {
      customerId: string;
      amount: number | string | Prisma.Decimal;
      type: 'DEBIT' | 'CREDIT';
      remarks?: string;
      date?: Date;
    },
    txClient?: Prisma.TransactionClient,
  ): Promise<CustomerLedgerEntryDto> {
    const execute = async (tx: Prisma.TransactionClient) => {
      const amountDec = this.toDecimal(params.amount);
      this.validateAmount(amountDec, 'Opening Balance');

      const isDebit = params.type === 'DEBIT';
      const debitAmount = isDebit ? amountDec : new Prisma.Decimal('0.00');
      const creditAmount = isDebit ? new Prisma.Decimal('0.00') : amountDec;

      const entry = await tx.customerLedgerEntry.create({
        data: {
          customerId: params.customerId,
          entryType: LedgerEntryType.OPENING_BALANCE,
          debitAmount,
          creditAmount,
          runningBalance: new Prisma.Decimal('0.00'), // will be updated in recalculate
          status: LedgerEntryStatus.ACTIVE,
          remarks: params.remarks || `Opening Balance (${params.type})`,
          date: params.date || new Date(),
        },
      });

      await this.recalculateCustomerBalance(params.customerId, tx);
      const reloaded = await tx.customerLedgerEntry.findUnique({ where: { id: entry.id } });
      return this.mapLedgerEntry(reloaded);
    };

    return txClient ? execute(txClient) : this.prisma.$transaction(execute);
  }

  /**
   * Record a SALE ledger entry for an invoice.
   * Debits the customer account (customer owes shop).
   * If this invoice replaces a previous version, marks the previous version's entry as SUPERSEDED.
   */
  async recordSale(
    params: {
      customerId: string;
      invoiceId: string;
      netAmount: number | string | Prisma.Decimal;
      invoiceNumber: string;
      parentInvoiceId?: string;
      remarks?: string;
      date?: Date;
    },
    txClient?: Prisma.TransactionClient,
  ): Promise<CustomerLedgerEntryDto> {
    const execute = async (tx: Prisma.TransactionClient) => {
      const amountDec = this.toDecimal(params.netAmount);
      this.validateAmount(amountDec, 'Sale Invoice');

      // If parent invoice exists, supersede its ledger entries
      if (params.parentInvoiceId) {
        await tx.customerLedgerEntry.updateMany({
          where: {
            customerId: params.customerId,
            referenceInvoiceId: params.parentInvoiceId,
            status: LedgerEntryStatus.ACTIVE,
          },
          data: {
            status: LedgerEntryStatus.SUPERSEDED,
            remarks: `Superseded by updated invoice ${params.invoiceNumber}`,
          },
        });
      }

      const entry = await tx.customerLedgerEntry.create({
        data: {
          customerId: params.customerId,
          entryType: LedgerEntryType.SALE,
          debitAmount: amountDec,
          creditAmount: new Prisma.Decimal('0.00'),
          runningBalance: new Prisma.Decimal('0.00'),
          status: LedgerEntryStatus.ACTIVE,
          referenceInvoiceId: params.invoiceId,
          remarks: params.remarks || `Invoice #${params.invoiceNumber}`,
          date: params.date || new Date(),
        },
      });

      await this.recalculateCustomerBalance(params.customerId, tx);
      const reloaded = await tx.customerLedgerEntry.findUnique({ where: { id: entry.id } });
      return this.mapLedgerEntry(reloaded);
    };

    return txClient ? execute(txClient) : this.prisma.$transaction(execute);
  }

  /**
   * Record a PAYMENT ledger entry.
   * Credits the customer account (reduces receivable or creates customer advance).
   */
  async recordPayment(
    params: {
      customerId: string;
      paymentReceiptId: string;
      amount: number | string | Prisma.Decimal;
      receiptNumber?: string;
      invoiceId?: string;
      remarks?: string;
      date?: Date;
    },
    txClient?: Prisma.TransactionClient,
  ): Promise<CustomerLedgerEntryDto> {
    const execute = async (tx: Prisma.TransactionClient) => {
      const amountDec = this.toDecimal(params.amount);
      this.validateAmount(amountDec, 'Payment Receipt');

      const entry = await tx.customerLedgerEntry.create({
        data: {
          customerId: params.customerId,
          entryType: LedgerEntryType.PAYMENT,
          debitAmount: new Prisma.Decimal('0.00'),
          creditAmount: amountDec,
          runningBalance: new Prisma.Decimal('0.00'),
          status: LedgerEntryStatus.ACTIVE,
          referencePaymentId: params.paymentReceiptId,
          referenceInvoiceId: params.invoiceId || null,
          remarks: params.remarks || `Payment Receipt #${params.receiptNumber || ''}`.trim(),
          date: params.date || new Date(),
        },
      });

      await this.recalculateCustomerBalance(params.customerId, tx);
      const reloaded = await tx.customerLedgerEntry.findUnique({ where: { id: entry.id } });
      return this.mapLedgerEntry(reloaded);
    };

    return txClient ? execute(txClient) : this.prisma.$transaction(execute);
  }

  /**
   * Record a RETURN ledger entry.
   * Physical jewellery/item is returned against an existing sale.
   * Credits the customer account for the returned goods value.
   * IMPORTANT: Does NOT double-count customer credit or refund.
   */
  async recordReturn(
    params: {
      customerId: string;
      amount: number | string | Prisma.Decimal;
      invoiceId?: string;
      referenceReturnId?: string;
      remarks?: string;
      metadata?: any;
      date?: Date;
    },
    txClient?: Prisma.TransactionClient,
  ): Promise<CustomerLedgerEntryDto> {
    const execute = async (tx: Prisma.TransactionClient) => {
      const amountDec = this.toDecimal(params.amount);
      this.validateAmount(amountDec, 'Return');

      const entry = await tx.customerLedgerEntry.create({
        data: {
          customerId: params.customerId,
          entryType: LedgerEntryType.RETURN,
          debitAmount: new Prisma.Decimal('0.00'),
          creditAmount: amountDec,
          runningBalance: new Prisma.Decimal('0.00'),
          status: LedgerEntryStatus.ACTIVE,
          referenceInvoiceId: params.invoiceId || null,
          referenceReturnId: params.referenceReturnId || null,
          remarks: params.remarks || 'Jewellery item returned',
          metadata: params.metadata ? JSON.stringify(params.metadata) : null,
          date: params.date || new Date(),
        },
      });

      await this.recalculateCustomerBalance(params.customerId, tx);
      const reloaded = await tx.customerLedgerEntry.findUnique({ where: { id: entry.id } });
      return this.mapLedgerEntry(reloaded);
    };

    return txClient ? execute(txClient) : this.prisma.$transaction(execute);
  }

  /**
   * Record a REFUND ledger entry.
   * Money is paid back to the customer (cash / bank payout).
   * Debits the customer account (reduces their credit/advance balance).
   */
  async recordRefund(
    params: {
      customerId: string;
      amount: number | string | Prisma.Decimal;
      invoiceId?: string;
      referenceReturnId?: string;
      referenceRefundId?: string;
      remarks?: string;
      metadata?: any;
      date?: Date;
    },
    txClient?: Prisma.TransactionClient,
  ): Promise<CustomerLedgerEntryDto> {
    const execute = async (tx: Prisma.TransactionClient) => {
      const amountDec = this.toDecimal(params.amount);
      this.validateAmount(amountDec, 'Refund');

      const entry = await tx.customerLedgerEntry.create({
        data: {
          customerId: params.customerId,
          entryType: LedgerEntryType.REFUND,
          debitAmount: amountDec,
          creditAmount: new Prisma.Decimal('0.00'),
          runningBalance: new Prisma.Decimal('0.00'),
          status: LedgerEntryStatus.ACTIVE,
          referenceInvoiceId: params.invoiceId || null,
          referenceReturnId: params.referenceReturnId || null,
          referenceRefundId: params.referenceRefundId || null,
          remarks: params.remarks || 'Monetary refund paid to customer',
          metadata: params.metadata ? JSON.stringify(params.metadata) : null,
          date: params.date || new Date(),
        },
      });

      await this.recalculateCustomerBalance(params.customerId, tx);
      const reloaded = await tx.customerLedgerEntry.findUnique({ where: { id: entry.id } });
      return this.mapLedgerEntry(reloaded);
    };

    return txClient ? execute(txClient) : this.prisma.$transaction(execute);
  }

  /**
   * Record a standalone CUSTOMER_CREDIT ledger entry.
   * Used when store credit is issued independently (promotional, loyalty, scheme advance).
   * Credits the customer account.
   */
  async recordCustomerCredit(
    params: {
      customerId: string;
      amount: number | string | Prisma.Decimal;
      remarks?: string;
      metadata?: any;
      date?: Date;
    },
    txClient?: Prisma.TransactionClient,
  ): Promise<CustomerLedgerEntryDto> {
    const execute = async (tx: Prisma.TransactionClient) => {
      const amountDec = this.toDecimal(params.amount);
      this.validateAmount(amountDec, 'Customer Credit');

      const entry = await tx.customerLedgerEntry.create({
        data: {
          customerId: params.customerId,
          entryType: LedgerEntryType.CUSTOMER_CREDIT,
          debitAmount: new Prisma.Decimal('0.00'),
          creditAmount: amountDec,
          runningBalance: new Prisma.Decimal('0.00'),
          status: LedgerEntryStatus.ACTIVE,
          remarks: params.remarks || 'Customer credit issued',
          metadata: params.metadata ? JSON.stringify(params.metadata) : null,
          date: params.date || new Date(),
        },
      });

      await this.recalculateCustomerBalance(params.customerId, tx);
      const reloaded = await tx.customerLedgerEntry.findUnique({ where: { id: entry.id } });
      return this.mapLedgerEntry(reloaded);
    };

    return txClient ? execute(txClient) : this.prisma.$transaction(execute);
  }

  /**
   * Record a financial ADJUSTMENT ledger entry.
   * Can be DEBIT (customer undercharged, correction adds debit) or CREDIT (waiver, discount correction).
   */
  async recordAdjustment(
    params: {
      customerId: string;
      type: 'DEBIT' | 'CREDIT';
      amount: number | string | Prisma.Decimal;
      reason?: string;
      remarks?: string;
      createdBy?: { id: string; name?: string; email?: string };
      metadata?: any;
      date?: Date;
    },
    txClient?: Prisma.TransactionClient,
  ): Promise<CustomerLedgerEntryDto> {
    const execute = async (tx: Prisma.TransactionClient) => {
      // Validate customer existence
      const customer = await tx.customer.findUnique({
        where: { id: params.customerId },
      });
      if (!customer) {
        throw new NotFoundException(`Customer with ID "${params.customerId}" not found`);
      }

      if (params.type !== 'DEBIT' && params.type !== 'CREDIT') {
        throw new BadRequestException('Adjustment direction must be either DEBIT or CREDIT');
      }

      const reasonStr = (params.reason || '').trim();
      const remarksStr = (params.remarks || '').trim();

      if (!reasonStr && !remarksStr) {
        throw new BadRequestException('Adjustment requires an explicit reason');
      }

      const finalRemarks =
        reasonStr && remarksStr && reasonStr !== remarksStr
          ? `${reasonStr} - ${remarksStr}`
          : reasonStr || remarksStr;

      const amountDec = this.toDecimal(params.amount);
      this.validateAmount(amountDec, 'Adjustment');

      const isDebit = params.type === 'DEBIT';
      const debitAmount = isDebit ? amountDec : new Prisma.Decimal('0.00');
      const creditAmount = isDebit ? new Prisma.Decimal('0.00') : amountDec;

      const metadataObj: Record<string, any> = {
        direction: params.type,
        ...(params.metadata || {}),
      };

      if (params.createdBy) {
        metadataObj.createdById = params.createdBy.id;
        if (params.createdBy.name) metadataObj.createdByName = params.createdBy.name;
        if (params.createdBy.email) metadataObj.createdByEmail = params.createdBy.email;
      }

      const entry = await tx.customerLedgerEntry.create({
        data: {
          customerId: params.customerId,
          entryType: LedgerEntryType.ADJUSTMENT,
          debitAmount,
          creditAmount,
          runningBalance: new Prisma.Decimal('0.00'),
          status: LedgerEntryStatus.ACTIVE,
          remarks: finalRemarks,
          metadata: Object.keys(metadataObj).length > 0 ? JSON.stringify(metadataObj) : null,
          date: params.date || new Date(),
        },
      });

      await this.recalculateCustomerBalance(params.customerId, tx);
      const reloaded = await tx.customerLedgerEntry.findUnique({ where: { id: entry.id } });
      return this.mapLedgerEntry(reloaded);
    };

    return txClient ? execute(txClient) : this.prisma.$transaction(execute);
  }

  /**
   * Invalidate an invoice and exclude its financial impact from customer balance.
   */
  async invalidateInvoice(
    invoiceId: string,
    txClient?: Prisma.TransactionClient,
  ): Promise<{ success: boolean; message: string }> {
    const execute = async (tx: Prisma.TransactionClient) => {
      const invoice = await tx.salesInvoice.findUnique({
        where: { id: invoiceId },
      });
      if (!invoice) {
        throw new NotFoundException(`Invoice with ID "${invoiceId}" not found`);
      }

      await tx.salesInvoice.update({
        where: { id: invoiceId },
        data: { status: 'INVALIDATED' },
      });

      await tx.customerLedgerEntry.updateMany({
        where: { referenceInvoiceId: invoiceId },
        data: { status: LedgerEntryStatus.INVALIDATED },
      });

      if (invoice.customerId) {
        await this.recalculateCustomerBalance(invoice.customerId, tx);
      }

      return {
        success: true,
        message: `Invoice #${invoice.invoiceNumber} invalidated and excluded from financial balance`,
      };
    };

    return txClient ? execute(txClient) : this.prisma.$transaction(execute);
  }

  /**
   * Restore an invalidated invoice and include its financial impact back into customer balance.
   */
  async restoreInvoice(
    invoiceId: string,
    txClient?: Prisma.TransactionClient,
  ): Promise<{ success: boolean; message: string }> {
    const execute = async (tx: Prisma.TransactionClient) => {
      const invoice = await tx.salesInvoice.findUnique({
        where: { id: invoiceId },
      });
      if (!invoice) {
        throw new NotFoundException(`Invoice with ID "${invoiceId}" not found`);
      }

      await tx.salesInvoice.update({
        where: { id: invoiceId },
        data: { status: 'ACTIVE' },
      });

      await tx.customerLedgerEntry.updateMany({
        where: { referenceInvoiceId: invoiceId },
        data: { status: LedgerEntryStatus.ACTIVE },
      });

      if (invoice.customerId) {
        await this.recalculateCustomerBalance(invoice.customerId, tx);
      }

      return {
        success: true,
        message: `Invoice #${invoice.invoiceNumber} restored and active in financial balance`,
      };
    };

    return txClient ? execute(txClient) : this.prisma.$transaction(execute);
  }

  /**
   * Generate a complete, explainable Account Statement for a customer.
   */
  async getCustomerStatement(customerId: string): Promise<CustomerAccountStatementDto> {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer) {
      throw new NotFoundException(`Customer with ID "${customerId}" not found`);
    }

    const entries = await this.prisma.customerLedgerEntry.findMany({
      where: { customerId },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    });

    let totalDebits = new Prisma.Decimal('0.00');
    let totalCredits = new Prisma.Decimal('0.00');
    const breakdownByType: Record<string, { debits: number; credits: number; count: number }> = {};

    for (const entry of entries) {
      const type = entry.entryType;
      if (!breakdownByType[type]) {
        breakdownByType[type] = { debits: 0, credits: 0, count: 0 };
      }
      breakdownByType[type].count += 1;

      if (entry.status === LedgerEntryStatus.ACTIVE) {
        const d = new Prisma.Decimal(entry.debitAmount);
        const c = new Prisma.Decimal(entry.creditAmount);
        totalDebits = totalDebits.plus(d);
        totalCredits = totalCredits.plus(c);
        breakdownByType[type].debits += Number(d);
        breakdownByType[type].credits += Number(c);
      }
    }

    const netBalance = totalDebits.minus(totalCredits);
    const storedBalance = new Prisma.Decimal(customer.currentBalance);
    const isReconciled = netBalance.equals(storedBalance);

    return {
      customerId: customer.id,
      customerName: customer.name,
      openingBalance: Number(customer.openingBalance),
      openingBalanceType: customer.openingBalanceType as 'DEBIT' | 'CREDIT',
      currentBalance: Number(storedBalance),
      totalDebits: Number(totalDebits),
      totalCredits: Number(totalCredits),
      netBalance: Number(netBalance),
      isReconciled,
      entriesCount: entries.length,
      breakdownByType,
      entries: entries.map((e) => this.mapLedgerEntry(e)),
    };
  }

  /**
   * Find entries for a customer with optional status filtering.
   */
  async getCustomerEntries(
    customerId: string,
    params?: {
      status?: string;
      entryType?: string;
      startDate?: string;
      endDate?: string;
      search?: string;
    },
  ): Promise<CustomerLedgerEntryDto[]> {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer) {
      throw new NotFoundException(`Customer with ID "${customerId}" not found`);
    }

    const where: any = { customerId };
    if (params?.status && params.status !== 'ALL') {
      where.status = params.status;
    }
    if (params?.entryType && params.entryType !== 'ALL') {
      where.entryType = params.entryType;
    }
    if (params?.startDate || params?.endDate) {
      where.date = {};
      if (params.startDate) {
        where.date.gte = new Date(params.startDate);
      }
      if (params.endDate) {
        where.date.lte = new Date(params.endDate + 'T23:59:59.999Z');
      }
    }
    if (params?.search && params.search.trim()) {
      const q = params.search.trim();
      where.OR = [
        { remarks: { contains: q, mode: 'insensitive' } },
        { referenceInvoice: { invoiceNumber: { contains: q, mode: 'insensitive' } } },
        { referencePayment: { receiptNumber: { contains: q, mode: 'insensitive' } } },
        { referencePayment: { referenceNumber: { contains: q, mode: 'insensitive' } } },
        { referenceReturn: { returnNumber: { contains: q, mode: 'insensitive' } } },
        { referenceRefund: { refundNumber: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const entries = await this.prisma.customerLedgerEntry.findMany({
      where,
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    });

    return entries.map((e) => this.mapLedgerEntry(e));
  }

  /**
   * Export Customer Account Statement as secure CSV
   */
  async exportCustomerStatementCsv(customerId: string, query?: { startDate?: string; endDate?: string }): Promise<string> {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer) {
      throw new NotFoundException(`Customer with ID "${customerId}" not found`);
    }

    const where: any = { customerId };
    if (query?.startDate || query?.endDate) {
      where.date = {};
      if (query.startDate) where.date.gte = new Date(query.startDate);
      if (query.endDate) where.date.lte = new Date(query.endDate + 'T23:59:59.999Z');
    }

    const entries = await this.prisma.customerLedgerEntry.findMany({
      where,
      include: {
        referenceInvoice: { select: { invoiceNumber: true } },
        referencePayment: { select: { receiptNumber: true } },
        referenceReturn: { select: { returnNumber: true } },
        referenceRefund: { select: { refundNumber: true } },
      },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    });

    const headers = [
      'Date',
      'Entry Type',
      'Reference Number',
      'Remarks',
      'Debit Amount (INR)',
      'Credit Amount (INR)',
      'Running Balance (INR)',
      'Status',
    ];

    const rows = entries.map((e) => {
      const ref =
        e.referenceInvoice?.invoiceNumber ||
        e.referencePayment?.receiptNumber ||
        e.referenceReturn?.returnNumber ||
        e.referenceRefund?.refundNumber ||
        e.referenceInvoiceId ||
        '';

      return [
        e.date instanceof Date ? e.date.toISOString().slice(0, 10) : String(e.date).slice(0, 10),
        e.entryType,
        ref,
        e.remarks || '',
        Number(e.debitAmount),
        Number(e.creditAmount),
        Number(e.runningBalance),
        e.status,
      ];
    });

    return generateCsv(headers, rows);
  }
}
