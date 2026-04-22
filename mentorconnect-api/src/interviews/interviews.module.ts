import { Module } from '@nestjs/common';
import { InterviewsController } from './interviews.controller';
import { InterviewsService } from './interviews.service';
import { GeminiService } from './gemini.service';

@Module({
  controllers: [InterviewsController],
  providers: [InterviewsService, GeminiService],
  exports: [InterviewsService],
})
export class InterviewsModule {}
