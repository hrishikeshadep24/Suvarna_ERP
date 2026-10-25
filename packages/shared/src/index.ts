import { z } from 'zod';

// ==========================================
// 1. Authentication & Users
// ==========================================

export enum UserRole {
  ADMIN = 'ADMIN',
  STAFF = 'STAFF',
}

export const LoginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export type LoginInput = z.infer<typeof LoginSchema>;

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

// ==========================================
// 2. Business Settings & Metal Rates
// ==========================================

export const UpdateBusinessSettingsSchema = z.object({
  shopName: z.string().min(2, 'Shop name is required'),
  tagline: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  stateCode: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  gstin: z.string().optional().nullable(),
  pan: z.string().optional().nullable(),
  bankName: z.string().optional().nullable(),
  bankAccountNo: z.string().optional().nullable(),
  bankIfsc: z.string().optional().nullable(),
  invoicePrefix: z.string().min(1, 'Invoice prefix is required'),
  termsConditions: z.string().optional().nullable(),
  defaultGstRate: z.number().min(0).max(100),
  todayGold22kRate: z.number().min(0),
  todayGold24kRate: z.number().min(0),
  todayGold18kRate: z.number().min(0).default(0),
  todayGold20kRate: z.number().min(0).default(0),
  todayGold14kRate: z.number().min(0).default(0),
  todaySilverRate: z.number().min(0),
});

export type UpdateBusinessSettingsInput = z.infer<typeof UpdateBusinessSettingsSchema>;

export interface BusinessSettingsDto {
  id: string;
  shopName: string;
  tagline?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  stateCode?: string | null;
  phone?: string | null;
  email?: string | null;
  gstin?: string | null;
  pan?: string | null;
  bankName?: string | null;
  bankAccountNo?: string | null;
  bankIfsc?: string | null;
  invoicePrefix: string;
  termsConditions?: string | null;
  defaultGstRate: number;
  todayGold22kRate: number;
  todayGold24kRate: number;
  todayGold18kRate?: number;
  todayGold20kRate?: number;
  todayGold14kRate?: number;
  todaySilverRate: number;
  updatedAt: string;
}

export interface DailyMetalRateDto {
  id: string;
  rateDate: string;
  gold22kRate: number;
  gold24kRate: number;
  gold18kRate?: number;
  gold20kRate?: number;
  gold14kRate?: number;
  silverRate: number;
  createdAt: string;
}

// ==========================================
// 3. Jewellery Categories
// ==========================================

export const CreateCategorySchema = z.object({
  name: z.string().min(2, 'Category name must be at least 2 characters'),
  metalType: z.string().default('GOLD'),
  defaultPurity: z.string().optional().nullable(),
  defaultHsnCode: z.string().default('7113'),
  gstRate: z.number().min(0).max(100).default(3.00),
  discountRate: z.number().min(0).max(100).default(0.00),
  isActive: z.boolean().default(true),
});

export const UpdateCategorySchema = z.object({
  name: z.string().min(2, 'Category name must be at least 2 characters').optional(),
  metalType: z.string().optional(),
  defaultPurity: z.string().optional().nullable(),
  defaultHsnCode: z.string().optional(),
  gstRate: z.number().min(0).max(100).optional(),
  discountRate: z.number().min(0).max(100).optional(),
  isActive: z.boolean().optional(),
});

export type CreateCategoryInput = z.input<typeof CreateCategorySchema>;
export type UpdateCategoryInput = z.input<typeof UpdateCategorySchema>;

export interface CategoryDto {
  id: string;
  name: string;
  metalType: string;
  defaultPurity?: string | null;
  defaultHsnCode: string;
  gstRate: number;
  discountRate?: number;
  isActive: boolean;
  createdAt: string;
}

// ==========================================
// 4. Customers & Customer Ledger
// ==========================================

export const CreateCustomerSchema = z.object({
  name: z.string().min(2, 'Customer name must be at least 2 characters'),
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  pan: z.string().optional().nullable(),
  gstin: z.string().optional().nullable(),
  openingBalance: z.number().default(0.00),
  openingBalanceType: z.enum(['DEBIT', 'CREDIT']).default('DEBIT'),
});

export const UpdateCustomerSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  pan: z.string().optional().nullable(),
  gstin: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

export type CreateCustomerInput = z.infer<typeof CreateCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof UpdateCustomerSchema>;

export interface CustomerDto {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pan?: string | null;
  gstin?: string | null;
  openingBalance: number;
  openingBalanceType: 'DEBIT' | 'CREDIT';
  currentBalance: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

// --- Customer Ledger Types (Phase 4.1) ---

export enum LedgerEntryType {
  OPENING_BALANCE = 'OPENING_BALANCE',
  SALE = 'SALE',
  PAYMENT = 'PAYMENT',
  RETURN = 'RETURN',
  REFUND = 'REFUND',
  CUSTOMER_CREDIT = 'CUSTOMER_CREDIT',
  ADJUSTMENT = 'ADJUSTMENT',
}

export enum LedgerEntryStatus {
  ACTIVE = 'ACTIVE',
  SUPERSEDED = 'SUPERSEDED',
  INVALIDATED = 'INVALIDATED',
}

export interface CustomerLedgerEntryDto {
  id: string;
  customerId: string;
  date: string;
  entryType: LedgerEntryType | string;
  debitAmount: number;
  creditAmount: number;
  runningBalance: number;
  status: LedgerEntryStatus | string;
  referenceInvoiceId?: string | null;
  referencePaymentId?: string | null;
  referenceReturnId?: string | null;
  referenceRefundId?: string | null;
  remarks?: string | null;
  metadata?: string | null;
  createdAt: string;
}

export interface CustomerAccountStatementDto {
  customerId: string;
  customerName: string;
  customerPhone?: string | null;
  openingBalance: number;
  openingBalanceType: 'DEBIT' | 'CREDIT';
  currentBalance: number;
  totalDebits: number;
  totalCredits: number;
  netBalance: number;
  isReconciled: boolean;
  entriesCount: number;
  breakdownByType: Record<string, { debits: number; credits: number; count: number }>;
  entries: CustomerLedgerEntryDto[];
}

// ==========================================
// 5. Billing & Sales Invoices (Phase 3.1)
// ==========================================

export const CreateSalesInvoiceItemSchema = z.object({
  inventoryItemId: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
  categoryName: z.string().min(1, 'Category name is required'),
  description: z.string().min(1, 'Description is required'),
  designStyle: z.string().optional().nullable(),
  metalType: z.string().default('GOLD'),
  purity: z.string().min(1, 'Purity is required'),
  grossWeight: z.number().min(0).default(0),
  netWeight: z.number().positive('Net weight must be greater than 0'),
  metalRatePerGram: z.number().positive('Metal rate must be greater than 0'),
  ratePerTola: z.number().min(0).optional().nullable(),
  hasStone: z.boolean().default(false),
  stoneType: z.string().optional().nullable(),
  stoneCarat: z.number().min(0).optional().nullable(),
  stoneWeight: z.number().min(0).optional().nullable(),
  stoneCharges: z.number().min(0).default(0),
  makingCharges: z.number().min(0).default(0),
  discountApplicable: z.boolean().default(false),
  discountPercentage: z.number().min(0).max(100).default(0),
});

export type CreateSalesInvoiceItemInput = z.input<typeof CreateSalesInvoiceItemSchema>;

export const CreateOldGoldExchangeItemSchema = z.object({
  description: z.string().min(1, 'Description is required'),
  grossWeight: z.number().positive('Gross weight must be greater than 0'),
  dustMeltingDeduction: z.number().min(0).default(0),
  netFineWeight: z.number().positive('Net fine weight must be greater than 0'),
  purityPercentage: z.number().min(0).max(100),
  ratePerGram: z.number().positive('Rate per gram must be greater than 0'),
  totalExchangeValue: z.number().positive('Total exchange value must be greater than 0'),
});

export type CreateOldGoldExchangeItemInput = z.input<typeof CreateOldGoldExchangeItemSchema>;

export interface OldGoldExchangeItemDto {
  id: string;
  invoiceId: string;
  description: string;
  grossWeight: number;
  dustMeltingDeduction: number;
  netFineWeight: number;
  purityPercentage: number;
  ratePerGram: number;
  totalExchangeValue: number;
}

export const CreateSalesInvoiceSchema = z.object({
  customerId: z.string().min(1, 'Customer is required'),
  items: z.array(CreateSalesInvoiceItemSchema).min(1, 'At least one item is required'),
  oldGoldItems: z.array(CreateOldGoldExchangeItemSchema).optional().default([]),
  oldGoldDeduction: z.number().min(0).optional().default(0),
  paymentMode: z.enum(['CASH', 'CARD', 'UPI', 'BANK_TRANSFER', 'CHEQUE']),
  notes: z.string().optional().nullable(),
  discountType: z.enum(['CATEGORY', 'OVERALL']).default('CATEGORY'),
  overallDiscountPercentage: z.number().min(0).max(100).default(0),
  overallDiscountAmount: z.number().min(0).default(0),
});

export type CreateSalesInvoiceInput = z.input<typeof CreateSalesInvoiceSchema>;

export const UpdateSalesInvoiceSchema = z.object({
  customerId: z.string().optional().nullable(),
  items: z.array(CreateSalesInvoiceItemSchema).min(1, 'At least one item is required'),
  oldGoldItems: z.array(CreateOldGoldExchangeItemSchema).optional().default([]),
  oldGoldDeduction: z.number().min(0).optional().default(0),
  paymentMode: z.enum(['CASH', 'CARD', 'UPI', 'BANK_TRANSFER', 'CHEQUE']),
  changeReason: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  discountType: z.enum(['CATEGORY', 'OVERALL']).default('CATEGORY'),
  overallDiscountPercentage: z.number().min(0).max(100).default(0),
  overallDiscountAmount: z.number().min(0).default(0),
});

export type UpdateSalesInvoiceInput = z.input<typeof UpdateSalesInvoiceSchema>;

export const CreateCorrectionRequestSchema = z.object({
  reason: z.string().min(5, 'Correction reason must be at least 5 characters'),
});

export const ResolveCorrectionRequestSchema = z.object({
  status: z.enum(['RESOLVED', 'REJECTED']),
  resolutionNotes: z.string().optional().nullable(),
});

export const InvalidateBillSchema = z.object({
  reason: z.string().min(3, 'Reason for invalidation is required'),
});

export type InvalidateBillInput = z.infer<typeof InvalidateBillSchema>;

export const RestoreBillSchema = z.object({
  reason: z.string().optional().nullable(),
});

export type RestoreBillInput = z.infer<typeof RestoreBillSchema>;

export interface SalesInvoiceItemDto {
  id: string;
  invoiceId: string;
  categoryId?: string | null;
  categoryName: string;
  description: string;
  designStyle?: string | null;
  metalType: string;
  purity: string;
  grossWeight: number;
  stoneWeight: number;
  stoneCarat: number;
  netWeight: number;
  metalRatePerGram: number;
  ratePerTola?: number | null;
  metalValue: number;
  hasStone: boolean;
  stoneType?: string | null;
  stoneCharges: number;
  makingCharges: number;
  discountApplicable: boolean;
  discountPercentage: number;
  discountAmount: number;
  itemSubtotal: number;
  taxableAmount: number;
  gstRate: number;
  gstAmount: number;
  totalItemAmount: number;
}

export interface PaymentReceiptDto {
  id: string;
  receiptNumber: string;
  date: string;
  invoiceId?: string | null;
  customerId?: string | null;
  paymentMode: string;
  amount: number;
  referenceNumber?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface SalesInvoiceHistoryDto {
  id: string;
  invoiceId: string;
  version: number;
  snapshot: any;
  changeReason?: string | null;
  changedById: string;
  changedByName?: string | null;
  changedByRole?: string | null;
  changedFields?: any;
  createdAt: string;
}

export interface BillCorrectionRequestDto {
  id: string;
  invoiceId: string;
  invoiceNumber?: string;
  customerName?: string;
  requestedById: string;
  requestedByName?: string | null;
  requestedByRole?: string | null;
  reason: string;
  status: 'PENDING' | 'RESOLVED' | 'REJECTED';
  resolvedById?: string | null;
  resolvedByName?: string | null;
  resolutionNotes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SalesInvoiceDto {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  customerId?: string | null;
  customerName: string;
  customerPhone?: string | null;
  goldRate22k: number;
  goldRate24k: number;
  goldRate18k?: number | null;
  goldRate20k?: number | null;
  goldRate14k?: number | null;
  silverRate?: number | null;
  grossItemsAmount: number;
  oldGoldDeduction?: number;
  totalDiscount: number;
  discountType?: 'CATEGORY' | 'OVERALL';
  overallDiscountPercentage?: number;
  overallDiscountAmount?: number;
  taxableAmount: number;
  gstRate: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTaxAmount: number;
  roundOff: number;
  netAmount: number;
  paidAmount: number;
  balanceAmount: number;
  status: string;
  version: number;
  isCurrent?: boolean;
  notes?: string | null;
  createdById: string;
  createdByName?: string | null;
  createdByRole?: string | null;
  editCount: number;
  lastEditedAt?: string | null;
  lastEditedById?: string | null;
  invalidatedAt?: string | null;
  invalidatedById?: string | null;
  invalidationReason?: string | null;
  restoredAt?: string | null;
  restoredById?: string | null;
  createdAt: string;
  updatedAt: string;
  items: SalesInvoiceItemDto[];
  oldGoldExchanges?: OldGoldExchangeItemDto[];
  payments: PaymentReceiptDto[];
  history?: SalesInvoiceHistoryDto[];
  correctionRequests?: BillCorrectionRequestDto[];
}

// ==========================================
// 6. Returns & Return Items (Phase 4.3)
// ==========================================

export enum ReturnStatus {
  ACTIVE = 'ACTIVE',
  VOIDED = 'VOIDED',
}

export enum ReturnReason {
  DEFECTIVE = 'DEFECTIVE',
  SIZE_FIT = 'SIZE_FIT',
  CHANGED_MIND = 'CHANGED_MIND',
  DISSATISFIED = 'DISSATISFIED',
  EXCHANGE_INTENT = 'EXCHANGE_INTENT',
  BILLING_CORRECTION = 'BILLING_CORRECTION',
  OTHER = 'OTHER',
}

export enum ReturnItemCondition {
  INTACT = 'INTACT',
  DAMAGED = 'DAMAGED',
  ALTERED = 'ALTERED',
  SCRAP = 'SCRAP',
}

export const CreateReturnItemSchema = z.object({
  invoiceItemId: z.string().uuid('Invalid invoice item ID'),
  returnWeight: z.number().min(0, 'Return weight cannot be negative').optional().nullable(),
  returnAmount: z.number().gt(0, 'Return amount must be greater than zero'),
  condition: z.nativeEnum(ReturnItemCondition).optional(),
  reason: z.string().optional().nullable(),
});

export const CreateReturnSchema = z.object({
  invoiceId: z.string().uuid('Invalid invoice ID'),
  customerId: z.string().uuid('Invalid customer ID'),
  returnDate: z.string().optional(),
  reason: z.nativeEnum(ReturnReason, {
    errorMap: () => ({ message: 'A valid return reason must be provided' }),
  }),
  remarks: z.string().optional().nullable(),
  items: z.array(CreateReturnItemSchema).min(1, 'At least one return item must be provided'),
});

export type CreateReturnItemInput = z.infer<typeof CreateReturnItemSchema>;
export type CreateReturnInput = z.infer<typeof CreateReturnSchema>;

export interface ReturnItemDto {
  id: string;
  returnId: string;
  invoiceItemId: string;
  description: string;
  returnWeight?: number | null;
  returnAmount: number;
  condition?: string | null;
  reason?: string | null;
  createdAt: string;
}

export interface ReturnDto {
  id: string;
  returnNumber: string;
  returnDate: string;
  invoiceId: string;
  invoiceNumber?: string;
  customerId: string;
  customerName?: string;
  returnAmount: number;
  reason: ReturnReason | string;
  remarks?: string | null;
  status: ReturnStatus | string;
  settlementStatus: ReturnSettlementStatus | string;
  settledAt?: string | null;
  settledById?: string | null;
  settledByName?: string | null;
  settlementRemarks?: string | null;
  createdById: string;
  createdByName?: string;
  createdAt: string;
  items?: ReturnItemDto[];
  refund?: RefundDto | null;
}

export interface InvoiceReturnableItemDto {
  invoiceItemId: string;
  categoryId: string;
  categoryName?: string;
  description: string;
  grossWeight: number;
  netWeight: number;
  totalItemAmount: number;
  alreadyReturnedAmount: number;
  remainingReturnableAmount: number;
  hasBeenReturned: boolean;
}

export interface InvoiceReturnableDto {
  invoiceId: string;
  invoiceNumber: string;
  invoiceDate: string;
  customerId: string | null;
  customerName: string;
  customerPhone?: string | null;
  invoiceNetAmount: number;
  totalAlreadyReturned: number;
  remainingReturnableAmount: number;
  isEligibleForReturn: boolean;
  ineligibilityReason?: string | null;
  isCurrent: boolean;
  status: string;
  version: number;
  items: InvoiceReturnableItemDto[];
}

// ==========================================
// 7. Settlement & Refunds (Phase 4.4)
// ==========================================

export enum ReturnSettlementStatus {
  UNSETTLED = 'UNSETTLED',
  REFUNDED = 'REFUNDED',
  CREDITED = 'CREDITED',
}

export enum RefundPaymentMethod {
  CASH = 'CASH',
  CARD = 'CARD',
  UPI = 'UPI',
}

export const ProcessRefundSchema = z.object({
  paymentMethod: z.nativeEnum(RefundPaymentMethod, {
    errorMap: () => ({ message: 'Payment method must be CASH, CARD, or UPI' }),
  }),
  amount: z.union([z.number(), z.string()]).optional(),
  refundDate: z.string().optional(),
  referenceNo: z.string().optional().nullable(),
  remarks: z.string().optional().nullable(),
});

export const SettleCustomerCreditSchema = z.object({
  remarks: z.string().optional().nullable(),
});

export type ProcessRefundInput = z.infer<typeof ProcessRefundSchema>;
export type SettleCustomerCreditInput = z.infer<typeof SettleCustomerCreditSchema>;

export interface RefundDto {
  id: string;
  refundNumber: string;
  refundDate: string;
  returnId: string;
  returnNumber?: string;
  invoiceId: string;
  invoiceNumber?: string;
  customerId: string;
  customerName?: string;
  amount: number;
  paymentMethod: RefundPaymentMethod | string;
  referenceNo?: string | null;
  remarks?: string | null;
  createdById: string;
  createdByName?: string;
  createdAt: string;
}

export interface ReturnSettlementDto {
  returnId: string;
  returnNumber: string;
  returnAmount: number;
  settlementStatus: ReturnSettlementStatus | string;
  settledAt?: string | null;
  settledById?: string | null;
  settledByName?: string | null;
  settlementRemarks?: string | null;
  refund?: RefundDto | null;
}

// ==========================================
// 8. Customer Ledger Adjustments (Phase 4.6)
// ==========================================

export const CreateAdjustmentSchema = z.object({
  type: z.enum(['DEBIT', 'CREDIT'], {
    errorMap: () => ({ message: 'Adjustment direction must be either DEBIT or CREDIT' }),
  }),
  amount: z.union([z.number(), z.string()]).pipe(
    z.coerce.number().gt(0, 'Adjustment amount must be strictly greater than zero (> 0)'),
  ),
  reason: z.string().trim().min(1, 'Adjustment reason is required'),
  remarks: z.string().optional().nullable(),
});

export type CreateAdjustmentInput = z.infer<typeof CreateAdjustmentSchema>;

// ==========================================
// 9. Pagination & Common Utilities
// ==========================================

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ==========================================
// 10. Analytics & Reporting (Phase 5)
// ==========================================

export const AnalyticsDateRangeSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export type AnalyticsDateRangeInput = z.infer<typeof AnalyticsDateRangeSchema>;

export const RevenueTrendsQuerySchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  groupBy: z.enum(['day', 'month']).default('day'),
});

export type RevenueTrendsQueryInput = z.infer<typeof RevenueTrendsQuerySchema>;

export interface SalesAnalyticsSummaryDto {
  period: {
    startDate?: string | null;
    endDate?: string | null;
  };
  grossSalesRevenue: number;
  totalItemDiscount: number;
  overallDiscount: number;
  totalDiscount: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTaxAmount: number;
  roundOff: number;
  netSalesRevenue: number;
  oldGoldDeduction: number;
  totalValidBills: number;
  invalidBillsCount: number;
  totalItemsCount: number;
  totalNetWeightGrams: number;
  totalGrossWeightGrams: number;
  totalStoneWeightGrams: number;
  totalReturnsAmount: number;
  totalReturnsCount: number;
  totalReturnedWeightGrams: number;
  netRevenueAfterReturns: number;
}

export interface CategoryAnalyticsItemDto {
  categoryId?: string | null;
  categoryName: string;
  metalType: string;
  itemsCount: number;
  totalGrossWeight: number;
  totalNetWeight: number;
  totalStoneWeight: number;
  totalRevenue: number;
  revenuePercentage: number;
  returnedItemsCount: number;
  returnedAmount: number;
  returnedWeight: number;
  netRevenue: number;
}

export interface MetalPurityAnalyticsDto {
  metalType: string;
  purity: string;
  itemsCount: number;
  netWeightGrams: number;
  grossWeightGrams: number;
  revenue: number;
  revenuePercentage: number;
}

export interface DecliningCategoryDto {
  categoryName: string;
  previousRevenue: number;
  currentRevenue: number;
  changePercentage: number;
  reason: string;
}

export interface UnusualReturnCategoryDto {
  categoryName: string;
  revenue: number;
  returnedAmount: number;
  returnRatePercentage: number;
  itemsReturnedCount: number;
}

export interface CategorySalesAnalyticsDto {
  period: {
    startDate?: string | null;
    endDate?: string | null;
  };
  categories: CategoryAnalyticsItemDto[];
  totalCategoriesCount: number;
  totalItemsCount: number;
  totalNetWeightGrams: number;
  totalGrossWeightGrams: number;
  totalRevenue: number;
  totalReturnsAmount: number;
  netRevenueAfterReturns: number;
  bestSellingByRevenue?: { categoryName: string; revenue: number } | null;
  bestSellingByWeight?: { categoryName: string; netWeight: number } | null;
  bestSellingByQuantity?: { categoryName: string; itemsCount: number } | null;
  metalBreakdown?: MetalPurityAnalyticsDto[];
  decliningCategories?: DecliningCategoryDto[];
  unusualReturnCategories?: UnusualReturnCategoryDto[];
}

export interface RevenueTrendPointDto {
  date: string;
  billsCount: number;
  itemsCount: number;
  grossSales: number;
  discounts: number;
  taxableAmount: number;
  taxAmount: number;
  netSales: number;
  returnsAmount: number;
  netRevenueAfterReturns: number;
  netWeightGrams: number;
}

export interface RevenueTrendsDto {
  period: {
    startDate?: string | null;
    endDate?: string | null;
  };
  groupBy: 'day' | 'month';
  trends: RevenueTrendPointDto[];
  totalNetSales: number;
  totalReturns: number;
  netRevenueAfterReturns: number;
}

export interface PaymentMethodItemDto {
  method: string;
  grossAmount: number;
  refundedAmount: number;
  netAmount: number;
  transactionsCount: number;
  percentageOfTotal: number;
}

export interface CustomerCreditSummaryDto {
  unpaidInvoiceBalance: number;
  unpaidInvoicesCount: number;
  storeCreditSettledFromReturns: number;
  storeCreditReturnsCount: number;
}

export interface PaymentMethodsAnalyticsDto {
  period: {
    startDate?: string | null;
    endDate?: string | null;
  };
  methods: PaymentMethodItemDto[];
  totalCollected: number;
  totalRefunded: number;
  netCollected: number;
  creditSummary: CustomerCreditSummaryDto;
}

// 10.2 Monthly Performance Analytics
export interface MonthlyCategoryShareDto {
  categoryName: string;
  revenue: number;
  netWeightGrams: number;
  itemsCount: number;
}

export interface MonthPerformanceDto {
  month: string; // 'YYYY-MM'
  grossSales: number;
  netSales: number;
  momGrowthPercentage: number | null;
  billsCount: number;
  averageBillValue: number;
  totalNetWeightGrams: number;
  averageNetWeightPerBill: number;
  uniqueCustomersCount: number;
  newCustomersCount: number;
  repeatCustomersCount: number;
  returnsAmount: number;
  returnRatePercentage: number; // (returnsAmount / grossSales) * 100
  topCategories: MonthlyCategoryShareDto[];
}

export interface MonthlyPerformanceDto {
  period: {
    startDate?: string | null;
    endDate?: string | null;
  };
  months: MonthPerformanceDto[];
  highestRevenueMonth: { month: string; netSales: number } | null;
  lowestRevenueMonth: { month: string; netSales: number } | null;
  averageMonthlyRevenue: number;
  overallMoMGrowth: number | null;
}

// 10.3 Customer Retention Analytics
export const CustomerRetentionQuerySchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  inactivityThresholdDays: z.coerce.number().optional().default(60),
});

export type CustomerRetentionQueryInput = z.infer<typeof CustomerRetentionQuerySchema>;

export interface LapsedCustomerOpportunityDto {
  customerId: string;
  customerName: string; // Privacy-safe: No phone, address, PAN, or GSTIN
  lastPurchaseDate: string;
  daysSinceLastPurchase: number;
  totalPurchasesCount: number;
  lifetimeSalesValue: number; // Historical sales value (not profit/margin)
  averageOrderValue: number;
  suggestedFollowUpReason: string;
}

export interface MonthlyRetentionPointDto {
  month: string;
  uniquePurchasingCustomers: number;
  newCustomers: number;
  repeatCustomers: number;
}

export interface CustomerRetentionDto {
  period: {
    startDate?: string | null;
    endDate?: string | null;
  };
  inactivityThresholdDays: number;
  totalCustomersCount: number;
  purchasingCustomersCount: number;
  repeatCustomersCount: number;
  repeatPurchaseRate: number; // (repeatCustomersCount / purchasingCustomersCount) * 100
  purchaseFrequency: number; // totalBills / purchasingCustomersCount
  averagePurchaseIntervalDays: number | null;
  monthlyRetention: MonthlyRetentionPointDto[];
  potentialLapsedOpportunities: LapsedCustomerOpportunityDto[];
  decliningCustomersCount: number;
}

// 10.4 Business Action Centre
export interface ActionInsightDto {
  id: string;
  type: 'PERFORMANCE' | 'RETENTION' | 'CATEGORY' | 'ALERT' | 'TARGET';
  title: string;
  description: string;
  comparisonPeriod: string;
  supportingMetric: string;
  suggestedAction: string;
  isRecommendation: boolean;
}

export interface MeasurableTargetDto {
  metric: string;
  currentValue: string;
  targetValue: string;
  rationale: string;
}

export interface BusinessActionCentreDto {
  generatedAt: string;
  period: {
    startDate?: string | null;
    endDate?: string | null;
  };
  insights: ActionInsightDto[];
  suggestedTargets: MeasurableTargetDto[];
  disclaimers: {
    profitDisclaimer: string;
    inventoryDisclaimer: string;
  };
}

// ==========================================
// 11. Inventory & Stock Tracking (Phase 6)
// ==========================================

export enum StockMovementType {
  PURCHASE_INWARD = 'PURCHASE_INWARD',
  SALE_OUTWARD = 'SALE_OUTWARD',
  SALE_VOID_INWARD = 'SALE_VOID_INWARD',
  CUSTOMER_RETURN_INWARD = 'CUSTOMER_RETURN_INWARD',
  SUPPLIER_RETURN_OUTWARD = 'SUPPLIER_RETURN_OUTWARD',
  EXCHANGE_INWARD = 'EXCHANGE_INWARD',
  ADJUSTMENT_ADD = 'ADJUSTMENT_ADD',
  ADJUSTMENT_REDUCE = 'ADJUSTMENT_REDUCE',
  DAMAGED = 'DAMAGED',
  SCRAP_MELT = 'SCRAP_MELT',
}

export enum InventoryItemStatus {
  IN_STOCK = 'IN_STOCK',
  RESERVED = 'RESERVED',
  SOLD = 'SOLD',
  RETURNED = 'RETURNED',
  DAMAGED = 'DAMAGED',
  MELTED = 'MELTED',
}

export const CreateSupplierSchema = z.object({
  name: z.string().min(1, 'Supplier name is required'),
  supplierCode: z.string().optional(),
  contactPerson: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  gstin: z.string().optional(),
  pan: z.string().optional(),
  openingBalance: z.coerce.number().optional().default(0),
});
export type CreateSupplierInput = z.input<typeof CreateSupplierSchema>;

export interface SupplierDto {
  id: string;
  supplierCode: string;
  name: string;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  gstin?: string | null;
  pan?: string | null;
  openingBalance: number;
  currentBalance: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export const CreateInventoryItemSchema = z.object({
  itemCode: z.string().optional(),
  trackingType: z.enum(['TAGGED', 'BULK']).default('TAGGED'),
  categoryId: z.string().optional(),
  categoryName: z.string().min(1, 'Category name is required'),
  metalType: z.string().default('GOLD'),
  purity: z.string().min(1, 'Purity is required'),
  hsnCode: z.string().default('7113'),
  description: z.string().min(1, 'Description is required'),
  designStyle: z.string().optional(),
  grossWeight: z.coerce.number().min(0.001, 'Gross weight must be greater than 0'),
  stoneWeight: z.coerce.number().optional().default(0),
  stoneCarat: z.coerce.number().optional().default(0),
  netWeight: z.coerce.number().min(0.001, 'Net weight must be greater than 0'),
  quantity: z.coerce.number().int().min(1).default(1),
  metalCostPerGram: z.coerce.number().min(0).default(0),
  makingChargeCost: z.coerce.number().min(0).default(0),
  stoneCost: z.coerce.number().min(0).default(0),
  supplierId: z.string().optional(),
});
export type CreateInventoryItemInput = z.input<typeof CreateInventoryItemSchema>;

export interface InventoryItemDto {
  id: string;
  itemCode: string;
  trackingType: string;
  categoryId?: string | null;
  categoryName: string;
  metalType: string;
  purity: string;
  hsnCode: string;
  description: string;
  designStyle?: string | null;
  grossWeight: number;
  stoneWeight: number;
  stoneCarat: number;
  netWeight: number;
  quantity: number;
  status: string;
  metalCostPerGram: number;
  makingChargeCost: number;
  stoneCost: number;
  totalPurchaseCost: number;
  supplierId?: string | null;
  supplierName?: string | null;
  purchaseDate: string;
  soldAt?: string | null;
  soldInvoiceId?: string | null;
  soldInvoiceNumber?: string | null;
  daysInStock?: number;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovementDto {
  id: string;
  movementNumber: string;
  movementDate: string;
  movementType: string;
  inventoryItemId: string;
  itemCode?: string;
  itemDescription?: string;
  categoryName?: string;
  quantityChange: number;
  grossWeightChange: number;
  netWeightChange: number;
  unitCost: number;
  totalCost: number;
  referenceType?: string | null;
  referenceId?: string | null;
  performedByName?: string | null;
  remarks?: string | null;
  createdAt: string;
}

export const StockAdjustmentSchema = z.object({
  inventoryItemId: z.string().min(1, 'Item ID is required'),
  adjustmentType: z.enum(['ADJUSTMENT_ADD', 'ADJUSTMENT_REDUCE', 'DAMAGED', 'SCRAP_MELT']),
  reason: z.string().min(1, 'Adjustment reason is required'),
  quantityChange: z.coerce.number().int().optional().default(1),
  grossWeightChange: z.coerce.number().optional(),
  netWeightChange: z.coerce.number().optional(),
});
export type StockAdjustmentInput = z.input<typeof StockAdjustmentSchema>;

export interface InventoryStockByMetalDto {
  metalType: string;
  purity: string;
  itemsCount: number;
  totalGrossWeight: number;
  totalNetWeight: number;
  totalValuation: number;
}

export interface InventorySummaryDto {
  totalInStockItems: number;
  totalInStockNetWeightGrams: number;
  totalInStockGrossWeightGrams: number;
  totalValuation: number;
  valuationMethod: string;
  stockByMetal: InventoryStockByMetalDto[];
  slowMovingCount: number;
  agingThresholdDays: number;
}

// ==========================================
// 12. Operating Expenses & Overhead (Phase 6)
// ==========================================

export enum ExpenseCategory {
  RENT = 'RENT',
  SALARIES = 'SALARIES',
  ELECTRICITY = 'ELECTRICITY',
  MAINTENANCE = 'MAINTENANCE',
  MARKETING = 'MARKETING',
  SECURITY = 'SECURITY',
  PACKAGING = 'PACKAGING',
  MISC = 'MISC',
}

export const CreateExpenseSchema = z.object({
  category: z.nativeEnum(ExpenseCategory, {
    errorMap: () => ({ message: 'A valid expense category must be selected' }),
  }),
  amount: z.coerce.number().gt(0, 'Expense amount must be greater than zero'),
  expenseDate: z.string().optional(),
  paymentMode: z.enum(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER']).default('CASH'),
  payeeName: z.string().optional(),
  referenceNumber: z.string().optional(),
  description: z.string().min(1, 'Expense description is required'),
});

export type CreateExpenseInput = z.input<typeof CreateExpenseSchema>;

export interface ExpenseDto {
  id: string;
  expenseNumber: string;
  expenseDate: string;
  category: string;
  amount: number;
  paymentMode: string;
  referenceNumber?: string | null;
  payeeName?: string | null;
  description: string;
  createdById: string;
  createdByName?: string | null;
  createdAt: string;
}

export interface ExpenseCategoryBreakdownDto {
  category: string;
  totalAmount: number;
  count: number;
  percentage: number;
}

export interface ExpenseSummaryDto {
  period: {
    startDate?: string | null;
    endDate?: string | null;
  };
  totalExpenses: number;
  expenseCount: number;
  breakdownByCategory: ExpenseCategoryBreakdownDto[];
}

// ==========================================
// 13. Profitability Analytics (Phase 6)
// ==========================================

export interface ProfitabilitySummaryDto {
  period: {
    startDate?: string | null;
    endDate?: string | null;
  };
  grossSales: number;
  netSalesRevenue: number;
  costOfGoodsSold: number;
  grossProfit: number;
  grossMarginPercentage: number;
  trackedSalesRevenue: number;
  untrackedSalesRevenue: number;
  trackedSalesSharePercentage: number;
  totalOperatingExpenses: number;
  netOperatingResult: number;
  netMarginPercentage: number;
  totalValidBills: number;
  trackedItemsCount: number;
  untrackedItemsCount: number;
  costingMethod: string; // 'SPECIFIC_IDENTIFICATION'
  disclaimer: string;
}

export interface CategoryProfitabilityItemDto {
  categoryId?: string | null;
  categoryName: string;
  metalType: string;
  trackedRevenue: number;
  untrackedRevenue: number;
  totalRevenue: number;
  cogs: number;
  grossProfit: number;
  grossMarginPercentage: number;
  itemsCount: number;
}

export interface ProfitabilityTrendPointDto {
  period: string; // 'YYYY-MM' or 'YYYY-MM-DD'
  grossSales: number;
  trackedSales: number;
  untrackedSales: number;
  cogs: number;
  grossProfit: number;
  operatingExpenses: number;
  netOperatingResult: number;
}

export interface ProfitabilityTrendsDto {
  period: {
    startDate?: string | null;
    endDate?: string | null;
  };
  groupBy: 'day' | 'month';
  trends: ProfitabilityTrendPointDto[];
  totalTrackedSales: number;
  totalCogs: number;
  totalGrossProfit: number;
  totalOperatingExpenses: number;
  totalNetOperatingResult: number;
}

// ==========================================
// 14. Customer Reactivation & Follow-ups (Phase 6)
// ==========================================

export enum FollowUpChannel {
  PHONE_CALL = 'PHONE_CALL',
  IN_STORE_VISIT = 'IN_STORE_VISIT',
  DIRECT_MESSAGE = 'DIRECT_MESSAGE',
  OTHER = 'OTHER',
}

export enum FollowUpType {
  LAPSED_REACTIVATION = 'LAPSED_REACTIVATION',
  ANNIVERSARY_GREETING = 'ANNIVERSARY_GREETING',
  NEW_COLLECTION = 'NEW_COLLECTION',
  CUSTOM_ORDER = 'CUSTOM_ORDER',
}

export enum FollowUpStatus {
  CONTACTED = 'CONTACTED',
  SCHEDULED = 'SCHEDULED',
  INTERESTED = 'INTERESTED',
  NOT_INTERESTED = 'NOT_INTERESTED',
  PURCHASED = 'PURCHASED',
}

export const CreateFollowUpSchema = z.object({
  customerId: z.string().uuid('Valid customer ID is required'),
  contactDate: z.string().optional(),
  channel: z.nativeEnum(FollowUpChannel).default(FollowUpChannel.PHONE_CALL),
  followUpType: z.nativeEnum(FollowUpType).default(FollowUpType.LAPSED_REACTIVATION),
  status: z.nativeEnum(FollowUpStatus).default(FollowUpStatus.CONTACTED),
  remarks: z.string().optional().nullable(),
  resultingInvoiceId: z.string().uuid().optional().nullable(),
  idempotencyKey: z.string().optional().nullable(),
});

export type CreateFollowUpInput = z.input<typeof CreateFollowUpSchema>;

export interface CustomerFollowUpDto {
  id: string;
  customerId: string;
  customerName?: string | null;
  contactDate: string;
  channel: string;
  followUpType: string;
  status: string;
  remarks?: string | null;
  recordedById: string;
  recordedByName?: string | null;
  resultingInvoiceId?: string | null;
  resultingInvoiceNumber?: string | null;
  createdAt: string;
}

export interface ReactivationCampaignMetricsDto {
  totalOutreachCount: number;
  contactedCount: number;
  interestedCount: number;
  notInterestedCount: number;
  convertedCount: number;
  conversionRatePercentage: number;
  attributedSalesRevenue: number;
}

// ==========================================
// 15. Indian Number to Words Utility
// ==========================================

const ONES_WORDS = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
];

const TENS_WORDS = [
  '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
];

function twoDigitToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES_WORDS[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return `${TENS_WORDS[ten]}${one > 0 ? ' ' + ONES_WORDS[one] : ''}`;
}

function threeDigitToWords(n: number): string {
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  const hundredPart = hundred > 0 ? `${ONES_WORDS[hundred]} Hundred` : '';
  const restPart = twoDigitToWords(rest);

  if (hundredPart && restPart) return `${hundredPart} ${restPart}`;
  return hundredPart || restPart;
}

export function numberToIndianWords(amount: number): string {
  if (!amount || isNaN(amount) || amount === 0) {
    return 'Zero Rupees Only';
  }

  const rounded = Math.round(amount * 100) / 100;
  const rupees = Math.floor(rounded);
  const paise = Math.round((rounded - rupees) * 100);

  let remaining = rupees;
  const parts: string[] = [];

  // Crores (1,00,00,000)
  const crores = Math.floor(remaining / 10000000);
  if (crores > 0) {
    parts.push(`${twoDigitToWords(crores)} Crore`);
    remaining %= 10000000;
  }

  // Lakhs (1,00,000)
  const lakhs = Math.floor(remaining / 100000);
  if (lakhs > 0) {
    parts.push(`${twoDigitToWords(lakhs)} Lakh`);
    remaining %= 100000;
  }

  // Thousands (1,000)
  const thousands = Math.floor(remaining / 1000);
  if (thousands > 0) {
    parts.push(`${twoDigitToWords(thousands)} Thousand`);
    remaining %= 1000;
  }

  // Hundreds & tens (100)
  if (remaining > 0) {
    parts.push(threeDigitToWords(remaining));
  }

  const rupeeString = parts.length > 0 ? parts.join(' ') + ' Rupees' : '';
  const paiseString = paise > 0 ? `${twoDigitToWords(paise)} Paise` : '';

  if (rupeeString && paiseString) {
    return `${rupeeString} and ${paiseString} Only`;
  } else if (rupeeString) {
    return `${rupeeString} Only`;
  } else if (paiseString) {
    return `${paiseString} Only`;
  }
  return 'Zero Rupees Only';
}




