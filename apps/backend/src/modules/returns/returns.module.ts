import { Module } from '@nestjs/common';
import { ReturnsController } from './returns.controller';
import { ReturnsService } from './returns.service';
import { LedgerModule } from '../ledger/ledger.module';

import { PrismaService } from '../../prisma.service';

@Module({
  imports: [LedgerModule],
  controllers: [ReturnsController],
  providers: [ReturnsService, PrismaService],
  exports: [ReturnsService],
})
export class ReturnsModule {}
