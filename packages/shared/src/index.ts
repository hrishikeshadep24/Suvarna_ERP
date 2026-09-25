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

export const CreateSalesInvoiceSchema = z.object({
  customerId: z.string().min(1, 'Customer is required'),
  items: z.array(CreateSalesInvoiceItemSchema).min(1, 'At least one item is required'),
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
