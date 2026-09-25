import { Module } from '@nestjs/common';
import { RefundsController } from './refunds.controller';
import { RefundsService } from './refunds.service';
import { LedgerModule } from '../ledger/ledger.module';
import { PrismaService } from '../../prisma.service';

@Module({
  imports: [LedgerModule],
  controllers: [RefundsController],
  providers: [RefundsService, PrismaService],
  exports: [RefundsService],
})
export class RefundsModule {}
