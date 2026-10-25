import { Module } from '@nestjs/common';
import { ProfitabilityService } from './profitability.service';
import { ProfitabilityController } from './profitability.controller';
import { PrismaService } from '../../prisma.service';

@Module({
  controllers: [ProfitabilityController],
  providers: [ProfitabilityService, PrismaService],
  exports: [ProfitabilityService],
})
export class ProfitabilityModule {}
