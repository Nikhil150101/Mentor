import { Module } from '@nestjs/common';
import { DisputesController } from './disputes.controller';
import { PrismaModule } from '../prisma';

@Module({
  imports: [PrismaModule],
  controllers: [DisputesController],
})
export class DisputesModule {}
