import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { SessionsGateway } from '../sessions/sessions.gateway';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private sessionsGateway: SessionsGateway,
  ) {}

  async send(userId: string, payload: { title: string; body: string; type: string; data?: any }) {
    // 1. Persist to DB
    const notification = await this.prisma.notification.create({
      data: { userId, ...payload },
    });

    // 2. Push real-time via Socket.IO
    this.sessionsGateway.sendToUser(userId, 'notification:new', notification);

    // 3. TODO: FCM push notification + email (add when FCM keys are configured)

    return notification;
  }

  async findByUser(userId: string, page = 1, limit = 30) {
    const [data, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where: { userId } }),
      this.prisma.notification.count({ where: { userId, isRead: false } }),
    ]);
    return { data, total, unreadCount, page, totalPages: Math.ceil(total / limit) };
  }

  async markAsRead(userId: string, notificationId: string) {
    return this.prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { isRead: true },
    });
  }

  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }
}
