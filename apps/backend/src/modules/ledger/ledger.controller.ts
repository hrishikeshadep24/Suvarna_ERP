import { Controller, Get, Post, Param, Query, Body, UseGuards, BadRequestException, Res } from '@nestjs/common';
import { LedgerService } from './ledger.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  UserRole,
  ApiResponse,
  CustomerAccountStatementDto,
  CustomerLedgerEntryDto,
  CreateAdjustmentSchema,
  CreateAdjustmentInput,
} from '@jewellery-erp/shared';

@Controller(['api/v1/customers/:id', 'customers/:id'])
export class LedgerController {
  constructor(private readonly ledgerService: LedgerService) {}

  @Get('statement')
  @UseGuards(AuthGuard)
  async getStatement(@Param('id') customerId: string): Promise<ApiResponse<CustomerAccountStatementDto>> {
    const statement = await this.ledgerService.getCustomerStatement(customerId);
    return {
      success: true,
      data: statement,
    };
  }

  @Get(['statement/export', 'export'])
  @UseGuards(AuthGuard)
  async exportStatement(
    @Param('id') customerId: string,
    @Res() res: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const csv = await this.ledgerService.exportCustomerStatementCsv(customerId, { startDate, endDate });
    const filename = `customer_statement_${customerId.slice(0, 8)}_${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(csv);
  }

  @Get('ledger')
  @UseGuards(AuthGuard)
  async getLedger(
    @Param('id') customerId: string,
    @Query('status') status?: string,
    @Query('entryType') entryType?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('search') search?: string,
  ): Promise<ApiResponse<CustomerLedgerEntryDto[]>> {
    const entries = await this.ledgerService.getCustomerEntries(customerId, {
      status,
      entryType,
      startDate,
      endDate,
      search,
    });
    return {
      success: true,
      data: entries,
    };
  }

  /**
   * Diagnostic / reconciliation balance recalculation.
   * Strictly restricted to ADMIN.
   */
  @Post('recalculate-balance')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async recalculateBalance(
    @Param('id') customerId: string,
  ): Promise<ApiResponse<{ currentBalance: number; isReconciled: boolean }>> {
    const balance = await this.ledgerService.recalculateCustomerBalance(customerId);
    const statement = await this.ledgerService.getCustomerStatement(customerId);
    return {
      success: true,
      message: 'Customer balance recalculated and reconciled successfully from ledger entries',
      data: {
        currentBalance: Number(balance),
        isReconciled: statement.isReconciled,
      },
    };
  }

  /**
   * Create a financial ADJUSTMENT ledger entry.
   * Strictly restricted to ADMIN.
   */
  @Post('adjustments')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async createAdjustment(
    @Param('id') customerId: string,
    @Body() body: any,
    @CurrentUser() user: any,
  ): Promise<ApiResponse<CustomerLedgerEntryDto>> {
    const parseResult = CreateAdjustmentSchema.safeParse(body);
    if (!parseResult.success) {
      throw new BadRequestException(
        parseResult.error.errors.map((e) => e.message).join('; '),
      );
    }
    const input: CreateAdjustmentInput = parseResult.data;

    const entry = await this.ledgerService.recordAdjustment({
      customerId,
      type: input.type,
      amount: input.amount,
      reason: input.reason,
      remarks: input.remarks || undefined,
      createdBy: user
        ? {
            id: user.id,
            name: user.name,
            email: user.email,
          }
        : undefined,
    });

    return {
      success: true,
      message: `${input.type} adjustment of ₹${Number(input.amount).toFixed(2)} recorded successfully`,
      data: entry,
    };
  }
}
