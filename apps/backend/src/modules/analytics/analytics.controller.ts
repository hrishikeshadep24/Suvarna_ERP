import { Controller, Get, Query, UseGuards, Res } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  UserRole,
  ApiResponse,
  SalesAnalyticsSummaryDto,
  CategorySalesAnalyticsDto,
  RevenueTrendsDto,
  PaymentMethodsAnalyticsDto,
  MonthlyPerformanceDto,
  CustomerRetentionDto,
  BusinessActionCentreDto,
} from '@jewellery-erp/shared';

@Controller('api/v1/analytics')
@UseGuards(AuthGuard, RolesGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('summary')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getSummary(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<ApiResponse<SalesAnalyticsSummaryDto>> {
    const data = await this.analyticsService.getSummary({ startDate, endDate });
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
  ): Promise<ApiResponse<CategorySalesAnalyticsDto>> {
    const data = await this.analyticsService.getCategoriesAnalytics({ startDate, endDate });
    return {
      success: true,
      data,
    };
  }

  @Get('revenue-trends')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getRevenueTrends(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('groupBy') groupBy?: 'day' | 'month',
  ): Promise<ApiResponse<RevenueTrendsDto>> {
    const data = await this.analyticsService.getRevenueTrends({
      startDate,
      endDate,
      groupBy,
    });
    return {
      success: true,
      data,
    };
  }

  @Get('payment-methods')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getPaymentMethods(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<ApiResponse<PaymentMethodsAnalyticsDto>> {
    const data = await this.analyticsService.getPaymentMethods({ startDate, endDate });
    return {
      success: true,
      data,
    };
  }

  @Get('monthly-performance')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getMonthlyPerformance(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<ApiResponse<MonthlyPerformanceDto>> {
    const data = await this.analyticsService.getMonthlyPerformance({ startDate, endDate });
    return {
      success: true,
      data,
    };
  }

  @Get('customer-retention')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getCustomerRetention(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('inactivityThresholdDays') inactivityThresholdDays?: number,
  ): Promise<ApiResponse<CustomerRetentionDto>> {
    const data = await this.analyticsService.getCustomerRetention({
      startDate,
      endDate,
      inactivityThresholdDays,
    });
    return {
      success: true,
      data,
    };
  }

  @Get('action-centre')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getBusinessActionCentre(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<ApiResponse<BusinessActionCentreDto>> {
    const data = await this.analyticsService.getBusinessActionCentre({ startDate, endDate });
    return {
      success: true,
      data,
    };
  }

  @Get('export/sales-register')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async exportSalesRegister(
    @Res() res: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('status') status?: string,
  ) {
    const csv = await this.analyticsService.exportSalesRegisterCsv({ startDate, endDate, status });
    const filename = `sales_register_${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(csv);
  }
}
