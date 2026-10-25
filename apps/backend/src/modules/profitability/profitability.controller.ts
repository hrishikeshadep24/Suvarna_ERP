import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ProfitabilityService } from './profitability.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  UserRole,
  ApiResponse,
  ProfitabilitySummaryDto,
  CategoryProfitabilityItemDto,
  ProfitabilityTrendsDto,
} from '@jewellery-erp/shared';

@Controller('api/v1/profitability')
@UseGuards(AuthGuard, RolesGuard)
export class ProfitabilityController {
  constructor(private readonly profitabilityService: ProfitabilityService) {}

  @Get('summary')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getSummary(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<ApiResponse<ProfitabilitySummaryDto>> {
    const data = await this.profitabilityService.getProfitabilitySummary(startDate, endDate);
    return {
      success: true,
      data,
    };
  }

  @Get('categories')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getCategories(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<ApiResponse<CategoryProfitabilityItemDto[]>> {
    const data = await this.profitabilityService.getCategoryProfitability(startDate, endDate);
    return {
      success: true,
      data,
    };
  }

  @Get('trends')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getTrends(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('groupBy') groupBy?: 'day' | 'month',
  ): Promise<ApiResponse<ProfitabilityTrendsDto>> {
    const data = await this.profitabilityService.getProfitabilityTrends(
      startDate,
      endDate,
      groupBy || 'month',
    );
    return {
      success: true,
      data,
    };
  }
}
