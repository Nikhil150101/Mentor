import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard } from '@nestjs/throttler';
import { PrismaModule } from './prisma';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { MentorsModule } from './mentors/mentors.module';
import { BookingsModule } from './bookings/bookings.module';
import { SessionsModule } from './sessions/sessions.module';
import { ReviewsModule } from './reviews/reviews.module';
import { InterviewsModule } from './interviews/interviews.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AdminModule } from './admin/admin.module';
import { ConversationsModule } from './conversations/conversations.module';
import { DisputesModule } from './disputes/disputes.module';
import { GlobalExceptionFilter } from './common/filters';

@Module({
  imports: [
    // Config
    ConfigModule.forRoot({ isGlobal: true }),

    // Scheduling (for cron jobs like no-show auto-cancel)
    ScheduleModule.forRoot(),

    // Rate limiting: 100 requests per minute per IP
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),

    // Database
    PrismaModule,

    // Feature modules
    AuthModule,
    UsersModule,
    MentorsModule,
    BookingsModule,
    SessionsModule,
    ReviewsModule,
    InterviewsModule,
    NotificationsModule,
    AdminModule,
    ConversationsModule,
    DisputesModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}

