import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from './prisma.service';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { SettingsModule } from './modules/settings/settings.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { CustomersModule } from './modules/customers/customers.module';
import { BillingModule } from './modules/billing/billing.module';
import { LedgerModule } from './modules/ledger/ledger.module';
import { ReturnsModule } from './modules/returns/returns.module';
import { RefundsModule } from './modules/refunds/refunds.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { ExpensesModule } from './modules/expenses/expenses.module';
import { ProfitabilityModule } from './modules/profitability/profitability.module';
import { RetentionModule } from './modules/retention/retention.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),
    AuthModule,
    UsersModule,
    SettingsModule,
    CategoriesModule,
    CustomersModule,
    BillingModule,
    LedgerModule,
    ReturnsModule,
    RefundsModule,
    AnalyticsModule,
    InventoryModule,
    ExpensesModule,
    ProfitabilityModule,
    RetentionModule,
  ],
  controllers: [],
  providers: [PrismaService],
})
export class AppModule {}
