import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ReturnsController } from './returns.controller';
import { ReturnReason } from '@jewellery-erp/shared';

describe('ReturnsController Unit Tests', () => {
  let controller: ReturnsController;
  let mockReturnsService: any;

  beforeEach(() => {
    mockReturnsService = {
      getInvoiceReturnable: vi.fn(),
      createReturn: vi.fn(),
      getReturnById: vi.fn(),
      getReturns: vi.fn(),
    };
    controller = new ReturnsController(mockReturnsService);
  });

  it('should call getInvoiceReturnable with invoiceId', async () => {
    const mockData = { invoiceId: 'inv-1', isEligibleForReturn: true } as any;
    mockReturnsService.getInvoiceReturnable.mockResolvedValueOnce(mockData);

    const res = await controller.getInvoiceReturnable('inv-1');
    expect(res.success).toBe(true);
    expect(res.data).toEqual(mockData);
    expect(mockReturnsService.getInvoiceReturnable).toHaveBeenCalledWith('inv-1');
  });

  it('should call createReturn with payload and user.id', async () => {
    const input = {
      invoiceId: 'inv-1',
      customerId: 'cust-1',
      reason: ReturnReason.DEFECTIVE,
      items: [{ invoiceItemId: 'item-1', returnAmount: 1000 }],
    };
    const mockReturnDto = { id: 'ret-1', returnNumber: 'RET-2026-0001', returnAmount: 1000 } as any;
    mockReturnsService.createReturn.mockResolvedValueOnce(mockReturnDto);

    const user = { id: 'user-admin', role: 'ADMIN' };
    const res = await controller.createReturn(input, user);

    expect(res.success).toBe(true);
    expect(res.data).toEqual(mockReturnDto);
    expect(mockReturnsService.createReturn).toHaveBeenCalledWith(input, 'user-admin');
  });

  it('should call getReturnById with return ID', async () => {
    const mockReturnDto = { id: 'ret-1', returnNumber: 'RET-2026-0001' } as any;
    mockReturnsService.getReturnById.mockResolvedValueOnce(mockReturnDto);

    const res = await controller.getReturnById('ret-1');
    expect(res.success).toBe(true);
    expect(res.data).toEqual(mockReturnDto);
    expect(mockReturnsService.getReturnById).toHaveBeenCalledWith('ret-1');
  });

  it('should call getReturns with parsed pagination and filter parameters', async () => {
    const mockList = { items: [], total: 0, page: 1, limit: 10, totalPages: 1 };
    mockReturnsService.getReturns.mockResolvedValueOnce(mockList);

    const res = await controller.getReturns('1', '10', 'cust-1', 'inv-1', '2026-01-01', '2026-03-31', 'RET-2026');
    expect(res.success).toBe(true);
    expect(res.data).toEqual(mockList);
    expect(mockReturnsService.getReturns).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      customerId: 'cust-1',
      invoiceId: 'inv-1',
      startDate: '2026-01-01',
      endDate: '2026-03-31',
      search: 'RET-2026',
    });
  });
});
