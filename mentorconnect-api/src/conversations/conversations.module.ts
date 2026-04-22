import { Module } from '@nestjs/common';
import { ConversationsController } from './conversations.controller';
import { PrismaModule } from '../prisma';
import { SessionsModule } from '../sessions/sessions.module';

@Module({
  imports: [PrismaModule, SessionsModule],
  controllers: [ConversationsController],
})
export class ConversationsModule {}
