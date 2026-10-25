import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AnalyticsService } from './analytics.service';
import { LedgerService } from '../ledger/ledger.service';
import { InventoryService } from '../inventory/inventory.service';

describe('CSV Exports Integration Tests', () => {
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      salesInvoice: {
        findMany: vi.fn(),
      },
      customer: {
        findUnique: vi.fn(),
      },
      customerLedgerEntry: {
        findMany: vi.fn(),
      },
      inventoryItem: {
        findMany: vi.fn(),
      },
    };
  });

  describe('Sales Register Export', () => {
    it('should generate sales register CSV with correct headers and sanitized cells', async () => {
      mockPrisma.salesInvoice.findMany.mockResolvedValue([
        {
          invoiceNumber: '19092026000001',
          invoiceDate: new Date('2026-09-19T10:00:00Z'),
          customerName: '=MALICIOUS_CUSTOMER',
          customerPhone: '9876543210',
          status: 'ACTIVE',
          grossItemsAmount: 50000,
          totalDiscount: 1000,
          taxableAmount: 49000,
          gstRate: 3.0,
          cgstAmount: 735,
          sgstAmount: 735,
          totalTaxAmount: 1470,
          roundOff: 0,
          netAmount: 50470,
          oldGoldDeduction: 10000,
          paidAmount: 40470,
          payments: [{ paymentMode: 'UPI' }],
          createdBy: { name: 'Cashier Staff' },
        },
      ]);

      const service = new AnalyticsService(mockPrisma);
      const csv = await service.exportSalesRegisterCsv({ startDate: '2026-09-01', endDate: '2026-09-30' });

      expect(csv).toContain('Invoice Number,Invoice Date,Customer Name,Customer Phone,Status');
      expect(csv).toContain('19092026000001');
      // Formula injection must be neutralized with leading single-quote
      expect(csv).toContain(`'=MALICIOUS_CUSTOMER`);
      expect(csv).toContain('50470');
      expect(csv).toContain('40470');
      expect(csv).toContain('UPI');
    });
  });

  describe('Customer Statement Export', () => {
    it('should generate customer statement CSV with running balances', async () => {
      mockPrisma.customer.findUnique.mockResolvedValue({ id: 'cust-1', name: 'Aarav Mehta' });
      mockPrisma.customerLedgerEntry.findMany.mockResolvedValue([
        {
          date: new Date('2026-09-01T10:00:00Z'),
          entryType: 'SALE',
          referenceInvoice: { invoiceNumber: 'INV-101' },
          remarks: 'Bangle purchase',
          debitAmount: 100000,
          creditAmount: 0,
          runningBalance: 100000,
          status: 'ACTIVE',
        },
        {
          date: new Date('2026-09-05T10:00:00Z'),
          entryType: 'PAYMENT',
          referencePayment: { receiptNumber: 'REC-201' },
          remarks: 'Bank NEFT',
          debitAmount: 0,
          creditAmount: 50000,
          runningBalance: 50000,
          status: 'ACTIVE',
        },
      ]);

      const service = new LedgerService(mockPrisma);
      const csv = await service.exportCustomerStatementCsv('cust-1');

      expect(csv).toContain('Date,Entry Type,Reference Number,Remarks,Debit Amount (INR),Credit Amount (INR),Running Balance (INR),Status');
      expect(csv).toContain('SALE,INV-101,Bangle purchase,100000,0,100000,ACTIVE');
      expect(csv).toContain('PAYMENT,REC-201,Bank NEFT,0,50000,50000,ACTIVE');
    });
  });

  describe('Inventory Valuation Export', () => {
    it('should generate inventory valuation CSV with cost attributes', async () => {
      mockPrisma.inventoryItem.findMany.mockResolvedValue([
        {
          itemCode: 'TAG-GOLD-001',
          categoryName: 'Necklace',
          description: '22K Handcrafted Choker',
          metalType: 'GOLD',
          purity: '22K (916)',
          grossWeight: 25.5,
          netWeight: 25.0,
          metalCostPerGram: 6800,
          makingChargeCost: 5000,
          stoneCost: 2000,
          totalPurchaseCost: 177000,
          status: 'IN_STOCK',
          supplier: { name: 'Surat Bullion Ltd' },
          purchaseDate: new Date('2026-08-15T00:00:00Z'),
        },
      ]);

      const service = new InventoryService(mockPrisma);
      const csv = await service.exportValuationCsv({ status: 'IN_STOCK' });

      expect(csv).toContain('Item Code,Category,Description,Metal Type,Purity,Gross Weight (g),Net Weight (g)');
      expect(csv).toContain('TAG-GOLD-001,Necklace,22K Handcrafted Choker,GOLD,22K (916),25.5,25,6800,5000,2000,177000,IN_STOCK,Surat Bullion Ltd,2026-08-15');
    });
  });
});
