import { Module } from '@nestjs/common';
import { RetentionService } from './retention.service';
import { RetentionController } from './retention.controller';
import { PrismaService } from '../../prisma.service';

@Module({
  controllers: [RetentionController],
  providers: [RetentionService, PrismaService],
  exports: [RetentionService],
})
export class RetentionModule {}
