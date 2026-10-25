import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ExpensesService } from './expenses.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  UserRole,
  UserDto,
  ApiResponse,
  ExpenseDto,
  CreateExpenseInput,
  ExpenseSummaryDto,
  PaginatedResponse,
} from '@jewellery-erp/shared';

@Controller('api/v1/expenses')
@UseGuards(AuthGuard, RolesGuard)
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async createExpense(
    @Body() input: CreateExpenseInput,
    @CurrentUser() user: UserDto,
  ): Promise<ApiResponse<ExpenseDto>> {
    const data = await this.expensesService.createExpense(input, user.id);
    return {
      success: true,
      data,
    };
  }

  @Get('summary')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getExpenseSummary(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<ApiResponse<ExpenseSummaryDto>> {
    const data = await this.expensesService.getExpenseSummary(startDate, endDate);
    return {
      success: true,
      data,
    };
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  async getExpenses(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('category') category?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<ApiResponse<PaginatedResponse<ExpenseDto>>> {
    const data = await this.expensesService.getExpenses({
      startDate,
      endDate,
      category,
      page,
      limit,
    });
    return {
      success: true,
      data,
    };
  }
}
