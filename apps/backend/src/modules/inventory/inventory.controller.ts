import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Res,
} from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  UserRole,
  UserDto,
  ApiResponse,
  SupplierDto,
  CreateSupplierInput,
  InventoryItemDto,
  CreateInventoryItemInput,
  StockMovementDto,
  StockAdjustmentInput,
  InventorySummaryDto,
} from '@jewellery-erp/shared';

@Controller('api/v1/inventory')
@UseGuards(AuthGuard, RolesGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  // ==========================================
  // Supplier Endpoints
  // ==========================================

  @Post('suppliers')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async createSupplier(
    @Body() input: CreateSupplierInput,
  ): Promise<ApiResponse<SupplierDto>> {
    const data = await this.inventoryService.createSupplier(input);
    return {
      success: true,
      data,
    };
  }

  @Get('suppliers')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getSuppliers(): Promise<ApiResponse<SupplierDto[]>> {
    const data = await this.inventoryService.getSuppliers();
    return {
      success: true,
      data,
    };
  }

  // ==========================================
  // Inventory Items Endpoints
  // ==========================================

  @Post('items')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async inwardItem(
    @Body() input: CreateInventoryItemInput,
    @CurrentUser() user: UserDto,
  ): Promise<ApiResponse<InventoryItemDto>> {
    const data = await this.inventoryService.inwardItem(input, user);
    return {
      success: true,
      data,
    };
  }

  @Get('items')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getItems(
    @Query('status') status?: string,
    @Query('categoryId') categoryId?: string,
    @Query('metalType') metalType?: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<ApiResponse<{ items: InventoryItemDto[]; total: number }>> {
    const data = await this.inventoryService.getItems({
      status,
      categoryId,
      metalType,
      search,
      page,
      limit,
    });
    return {
      success: true,
      data,
    };
  }

  @Get('items/by-code/:code')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getItemByCode(
    @Param('code') code: string,
  ): Promise<ApiResponse<InventoryItemDto>> {
    const data = await this.inventoryService.getItemByCode(code);
    return {
      success: true,
      data,
    };
  }

  // ==========================================
  // Stock Adjustment & Audit Ledger
  // ==========================================

  @Post('adjustments')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async adjustStock(
    @Body() input: StockAdjustmentInput,
    @CurrentUser() user: UserDto,
  ): Promise<ApiResponse<StockMovementDto>> {
    const data = await this.inventoryService.adjustStock(input, user);
    return {
      success: true,
      data,
    };
  }

  @Get('summary')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getInventorySummary(
    @Query('agingThresholdDays') agingThresholdDays?: number,
  ): Promise<ApiResponse<InventorySummaryDto>> {
    const data = await this.inventoryService.getInventorySummary(
      agingThresholdDays ? Number(agingThresholdDays) : 90,
    );
    return {
      success: true,
      data,
    };
  }

  @Get('movements')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getStockMovements(
    @Query('inventoryItemId') inventoryItemId?: string,
    @Query('movementType') movementType?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<ApiResponse<StockMovementDto[]>> {
    const data = await this.inventoryService.getStockMovements({
      inventoryItemId,
      movementType,
      startDate,
      endDate,
    });
    return {
      success: true,
      data,
    };
  }

  @Get('export/valuation')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async exportValuation(
    @Res() res: any,
    @Query('status') status?: string,
    @Query('categoryId') categoryId?: string,
  ) {
    const csv = await this.inventoryService.exportValuationCsv({ status, categoryId });
    const filename = `inventory_valuation_${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(csv);
  }
}
