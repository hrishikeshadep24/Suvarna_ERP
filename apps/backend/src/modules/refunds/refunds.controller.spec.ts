import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RefundsController } from './refunds.controller';
import { RefundPaymentMethod } from '@jewellery-erp/shared';

describe('RefundsController Unit Tests', () => {
  let controller: RefundsController;
  let mockRefundsService: any;

  beforeEach(() => {
    mockRefundsService = {
      processRefund: vi.fn(),
      settleAsCustomerCredit: vi.fn(),
      getReturnSettlement: vi.fn(),
      getRefundById: vi.fn(),
      getRefunds: vi.fn(),
    };
    controller = new RefundsController(mockRefundsService);
  });

  it('should call processRefund with returnId, input, and user.id', async () => {
    const input = {
      paymentMethod: RefundPaymentMethod.CASH,
      referenceNo: 'CASH-001',
      remarks: 'Returned in cash',
    };
    const mockRefundDto = {
      id: 'ref-1',
      refundNumber: 'REF-2026-0001',
      amount: 1500,
    } as any;
    mockRefundsService.processRefund.mockResolvedValueOnce(mockRefundDto);

    const user = { id: 'admin-1', role: 'ADMIN' };
    const res = await controller.processRefund('ret-1', input, user);

    expect(res.success).toBe(true);
    expect(res.data).toEqual(mockRefundDto);
    expect(mockRefundsService.processRefund).toHaveBeenCalledWith('ret-1', input, 'admin-1');
  });

  it('should call settleCustomerCredit with returnId, input, and user.id', async () => {
    const input = { remarks: 'Customer retained as store credit' };
    const mockSettlementDto = {
      returnId: 'ret-1',
      settlementStatus: 'CREDITED',
    } as any;
    mockRefundsService.settleAsCustomerCredit.mockResolvedValueOnce(mockSettlementDto);

    const user = { id: 'admin-1', role: 'ADMIN' };
    const res = await controller.settleCustomerCredit('ret-1', input, user);

    expect(res.success).toBe(true);
    expect(res.data).toEqual(mockSettlementDto);
    expect(mockRefundsService.settleAsCustomerCredit).toHaveBeenCalledWith('ret-1', input, 'admin-1');
  });

  it('should call getReturnSettlement with returnId', async () => {
    const mockSettlementDto = { returnId: 'ret-1', settlementStatus: 'UNSETTLED' } as any;
    mockRefundsService.getReturnSettlement.mockResolvedValueOnce(mockSettlementDto);

    const res = await controller.getReturnSettlement('ret-1');
    expect(res.success).toBe(true);
    expect(res.data).toEqual(mockSettlementDto);
    expect(mockRefundsService.getReturnSettlement).toHaveBeenCalledWith('ret-1');
  });

  it('should call getRefundById with refund ID', async () => {
    const mockRefundDto = { id: 'ref-1', refundNumber: 'REF-2026-0001' } as any;
    mockRefundsService.getRefundById.mockResolvedValueOnce(mockRefundDto);

    const res = await controller.getRefundById('ref-1');
    expect(res.success).toBe(true);
    expect(res.data).toEqual(mockRefundDto);
    expect(mockRefundsService.getRefundById).toHaveBeenCalledWith('ref-1');
  });

  it('should call getRefunds with query parameters', async () => {
    const mockList = { items: [], total: 0, page: 1, limit: 10, totalPages: 1 };
    mockRefundsService.getRefunds.mockResolvedValueOnce(mockList);

    const res = await controller.getRefunds('1', '10', 'cust-1', 'inv-1', 'ret-1', 'CASH');
    expect(res.success).toBe(true);
    expect(res.data).toEqual(mockList);
    expect(mockRefundsService.getRefunds).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      customerId: 'cust-1',
      invoiceId: 'inv-1',
      returnId: 'ret-1',
      paymentMethod: 'CASH',
      startDate: undefined,
      endDate: undefined,
      search: undefined,
    });
  });
});
