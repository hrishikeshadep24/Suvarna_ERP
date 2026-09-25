import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { RefundsService } from './refunds.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  UserRole,
  ProcessRefundInput,
  SettleCustomerCreditInput,
  RefundDto,
  ReturnSettlementDto,
  ApiResponse,
  PaginatedResponse,
} from '@jewellery-erp/shared';

@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class RefundsController {
  constructor(private readonly refundsService: RefundsService) {}

  /**
   * Process monetary refund for an active return.
   * Restricted to ADMIN role only.
   */
  @Post(['api/v1/returns/:id/refund', 'returns/:id/refund'])
  @HttpCode(HttpStatus.CREATED)
  @Roles(UserRole.ADMIN)
  async processRefund(
    @Param('id') returnId: string,
    @Body() input: ProcessRefundInput,
    @CurrentUser() user: any,
  ): Promise<ApiResponse<RefundDto>> {
    const data = await this.refundsService.processRefund(returnId, input, user.id);
    return {
      success: true,
      message: `Refund #${data.refundNumber} processed successfully`,
      data,
    };
  }

  /**
   * Settle an active return as CUSTOMER CREDIT.
   * Restricted to ADMIN role only.
   */
  @Post(['api/v1/returns/:id/credit', 'returns/:id/credit'])
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN)
  async settleCustomerCredit(
    @Param('id') returnId: string,
    @Body() input: SettleCustomerCreditInput,
    @CurrentUser() user: any,
  ): Promise<ApiResponse<ReturnSettlementDto>> {
    const data = await this.refundsService.settleAsCustomerCredit(returnId, input, user.id);
    return {
      success: true,
      message: `Return #${data.returnNumber} settled as Customer Credit successfully`,
      data,
    };
  }

  /**
   * Get settlement status and details for a return.
   * Accessible by ADMIN and STAFF.
   */
  @Get(['api/v1/returns/:id/settlement', 'returns/:id/settlement'])
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getReturnSettlement(
    @Param('id') returnId: string,
  ): Promise<ApiResponse<ReturnSettlementDto>> {
    const data = await this.refundsService.getReturnSettlement(returnId);
    return {
      success: true,
      data,
    };
  }

  /**
   * Get single refund by ID.
   * Accessible by ADMIN and STAFF.
   */
  @Get(['api/v1/refunds/:id', 'refunds/:id'])
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getRefundById(
    @Param('id') id: string,
  ): Promise<ApiResponse<RefundDto>> {
    const data = await this.refundsService.getRefundById(id);
    return {
      success: true,
      data,
    };
  }

  /**
   * List refunds with pagination and filters.
   * Accessible by ADMIN and STAFF.
   */
  @Get(['api/v1/refunds', 'refunds'])
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getRefunds(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('customerId') customerId?: string,
    @Query('invoiceId') invoiceId?: string,
    @Query('returnId') returnId?: string,
    @Query('paymentMethod') paymentMethod?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('search') search?: string,
  ): Promise<ApiResponse<PaginatedResponse<RefundDto>>> {
    const data = await this.refundsService.getRefunds({
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      customerId,
      invoiceId,
      returnId,
      paymentMethod,
      startDate,
      endDate,
      search,
    });
    return {
      success: true,
      data,
    };
  }
}
