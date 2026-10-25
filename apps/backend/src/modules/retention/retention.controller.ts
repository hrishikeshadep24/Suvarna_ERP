import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { RetentionService } from './retention.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  UserRole,
  UserDto,
  ApiResponse,
  CustomerFollowUpDto,
  CreateFollowUpInput,
  ReactivationCampaignMetricsDto,
  PaginatedResponse,
} from '@jewellery-erp/shared';

@Controller('api/v1/retention')
@UseGuards(AuthGuard, RolesGuard)
export class RetentionController {
  constructor(private readonly retentionService: RetentionService) {}

  @Post('follow-up')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async createFollowUp(
    @Body() input: CreateFollowUpInput,
    @CurrentUser() user: UserDto,
  ): Promise<ApiResponse<CustomerFollowUpDto>> {
    const data = await this.retentionService.createFollowUp(input, user.id);
    return {
      success: true,
      data,
    };
  }

  @Get('follow-ups')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getFollowUps(
    @Query('customerId') customerId?: string,
    @Query('status') status?: string,
    @Query('channel') channel?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<ApiResponse<PaginatedResponse<CustomerFollowUpDto>>> {
    const data = await this.retentionService.getFollowUps({
      customerId,
      status,
      channel,
      startDate,
      endDate,
      page,
      limit,
    });
    return {
      success: true,
      data,
    };
  }

  @Get('campaign-performance')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getCampaignPerformance(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<ApiResponse<ReactivationCampaignMetricsDto>> {
    const data = await this.retentionService.getCampaignPerformance(startDate, endDate);
    return {
      success: true,
      data,
    };
  }
}
