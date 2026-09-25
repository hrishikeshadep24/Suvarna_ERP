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
import { ReturnsService } from './returns.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  UserRole,
  CreateReturnInput,
  ReturnDto,
  InvoiceReturnableDto,
  ApiResponse,
  PaginatedResponse,
} from '@jewellery-erp/shared';

@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class ReturnsController {
  constructor(private readonly returnsService: ReturnsService) {}

  /**
   * Helper endpoint to inspect returnable items and eligibility for a sales invoice.
   * Exposes:
   * - invoice eligibility
   * - current version status
   * - customer info
   * - item-by-item breakdown of original eligible value, already returned value, remaining returnable value
   */
  @Get(['api/v1/invoices/:id/returnable', 'invoices/:id/returnable'])
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getInvoiceReturnable(
    @Param('id') invoiceId: string,
  ): Promise<ApiResponse<InvoiceReturnableDto>> {
    const data = await this.returnsService.getInvoiceReturnable(invoiceId);
    return {
      success: true,
      data,
    };
  }

  /**
   * Create a new Return against an active invoice.
   * Atomically records Return, ReturnItems, CREDIT ledger entry, and updates balance.
   */
  @Post(['api/v1/returns', 'returns'])
  @HttpCode(HttpStatus.CREATED)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async createReturn(
    @Body() input: CreateReturnInput,
    @CurrentUser() user: any,
  ): Promise<ApiResponse<ReturnDto>> {
    const data = await this.returnsService.createReturn(input, user.id);
    return {
      success: true,
      message: `Return #${data.returnNumber} created successfully`,
      data,
    };
  }

  /**
   * Get single return by ID.
   */
  @Get(['api/v1/returns/:id', 'returns/:id'])
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getReturnById(
    @Param('id') id: string,
  ): Promise<ApiResponse<ReturnDto>> {
    const data = await this.returnsService.getReturnById(id);
    return {
      success: true,
      data,
    };
  }

  /**
   * List returns with pagination and query filters.
   */
  @Get(['api/v1/returns', 'returns'])
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getReturns(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('customerId') customerId?: string,
    @Query('invoiceId') invoiceId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('search') search?: string,
  ): Promise<ApiResponse<PaginatedResponse<ReturnDto>>> {
    const data = await this.returnsService.getReturns({
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      customerId,
      invoiceId,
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
