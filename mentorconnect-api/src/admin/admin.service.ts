import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { MentorApplicationStatus } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getDashboard() {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers, totalMentors, totalBookings,
      sessionsToday, pendingApplications,
      revenueResult, avgRatingResult,
      recentTransactions
    ] = await Promise.all([
      this.prisma.user.count({ where: { role: 'USER' } }),
      this.prisma.mentorProfile.count({ where: { applicationStatus: 'APPROVED' } }),
      this.prisma.booking.count(),
      this.prisma.session.count({ where: { createdAt: { gte: todayStart } } }),
      this.prisma.mentorProfile.count({ where: { applicationStatus: 'PENDING' } }),
      this.prisma.transaction.aggregate({
        _sum: { amount: true, platformFee: true },
        where: { status: 'succeeded' },
      }),
      this.prisma.review.aggregate({ _avg: { rating: true } }),
      this.prisma.transaction.findMany({
        where: {
          status: 'succeeded',
          createdAt: { gte: sevenDaysAgo }
        },
        select: { createdAt: true, amount: true }
      })
    ]);

    // Build 7-day revenue trend
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const revenueTrend = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(now.getTime() - (6 - i) * 24 * 60 * 60 * 1000);
      return { name: days[d.getDay()], revenue: 0, dateStr: d.toDateString() };
    });

    recentTransactions.forEach(tx => {
      const txLine = revenueTrend.find(r => r.dateStr === tx.createdAt.toDateString());
      if (txLine) txLine.revenue += (tx.amount / 100);
    });

    return {
      totalUsers,
      totalMentors,
      totalBookings,
      sessionsToday,
      pendingApplications,
      totalRevenue: revenueResult._sum.amount || 0,
      platformEarnings: revenueResult._sum.platformFee || 0,
      avgRating: avgRatingResult._avg.rating || 0,
      revenueTrend: revenueTrend.map(({ name, revenue }) => ({ name, revenue }))
    };
  }

  async getUsers(query: { page?: number; limit?: number; search?: string; role?: string }) {
    const { page = 1, limit = 20, search, role } = query;
    const where: any = {};
    if (role) where.role = role;
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true, email: true, firstName: true, lastName: true,
          role: true, isVerified: true, isSuspended: true, createdAt: true,
          _count: { select: { bookings: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async suspendUser(userId: string, adminId: string) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { isSuspended: true },
    });
    await this.prisma.auditLog.create({
      data: { adminId, action: 'suspend_user', target: userId },
    });
    return user;
  }

  async unsuspendUser(userId: string, adminId: string) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { isSuspended: false },
    });
    await this.prisma.auditLog.create({
      data: { adminId, action: 'unsuspend_user', target: userId },
    });
    return user;
  }

  async getMentorApplications(status?: string, page = 1, limit = 20) {
    const where: any = {};
    if (status) where.applicationStatus = status;

    const [data, total] = await Promise.all([
      this.prisma.mentorProfile.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
          skills: true,
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.mentorProfile.count({ where }),
    ]);
    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async approveMentor(mentorId: string, adminId: string) {
    const mentor = await this.prisma.mentorProfile.update({
      where: { id: mentorId },
      data: { applicationStatus: MentorApplicationStatus.APPROVED },
    });
    await this.prisma.auditLog.create({
      data: { adminId, action: 'approve_mentor', target: mentorId },
    });
    return mentor;
  }

  async rejectMentor(mentorId: string, adminId: string, reason: string) {
    const mentor = await this.prisma.mentorProfile.update({
      where: { id: mentorId },
      data: {
        applicationStatus: MentorApplicationStatus.REJECTED,
        rejectionReason: reason,
      },
    });
    await this.prisma.auditLog.create({
      data: { adminId, action: 'reject_mentor', target: mentorId, details: { reason } },
    });
    return mentor;
  }

  async getTransactions(page = 1, limit = 20) {
    const [data, total] = await Promise.all([
      this.prisma.transaction.findMany({
        include: {
          booking: {
            include: {
              user: { select: { id: true, firstName: true, lastName: true } },
              mentor: { include: { user: { select: { id: true, firstName: true, lastName: true } } } },
            },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.transaction.count(),
    ]);
    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async getBookings(page = 1, limit = 20, status?: string) {
    const where: any = {};
    if (status) where.status = status;

    const [data, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true } },
          mentor: {
            include: {
              user: { select: { id: true, firstName: true, lastName: true } },
            },
          },
          session: { select: { id: true, status: true, startedAt: true, endedAt: true, durationSecs: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.booking.count({ where }),
    ]);
    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async getDisputes(status?: string, page = 1, limit = 20) {
    const where: any = {};
    if (status) where.status = status;

    const [data, total] = await Promise.all([
      this.prisma.dispute.findMany({
        where,
        include: {
          booking: {
            include: {
              user: { select: { id: true, firstName: true, lastName: true, email: true } },
              mentor: {
                include: {
                  user: { select: { id: true, firstName: true, lastName: true } },
                },
              },
            },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.dispute.count({ where }),
    ]);
    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async resolveDispute(disputeId: string, adminId: string, body: { resolution: string; status: string }) {
    const dispute = await this.prisma.dispute.update({
      where: { id: disputeId },
      data: {
        status: body.status,
        resolution: body.resolution,
        resolvedBy: adminId,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        adminId,
        action: 'resolve_dispute',
        target: disputeId,
        details: { resolution: body.resolution, status: body.status },
      },
    });

    // If resolved with refund, update booking status
    if (body.status === 'resolved') {
      await this.prisma.booking.update({
        where: { id: dispute.bookingId },
        data: { status: 'CANCELLED', cancelledBy: `admin-dispute-${adminId}` },
      });
    }

    return dispute;
  }

  async getActiveSessions() {
    const sessions = await this.prisma.session.findMany({
      where: {
        status: { in: ['WAITING', 'ACTIVE'] },
      },
      include: {
        booking: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, email: true } },
            mentor: {
              include: {
                user: { select: { id: true, firstName: true, lastName: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sessions.map(s => ({
      id: s.id,
      bookingId: s.bookingId,
      status: s.status,
      livekitRoom: s.livekitRoom,
      startedAt: s.startedAt,
      durationSecs: s.durationSecs,
      createdAt: s.createdAt,
      user: s.booking.user,
      mentor: s.booking.mentor?.user,
      duration: s.booking.duration,
      amount: s.booking.amount,
    }));
  }

  async getMentorsDetailed(page: number | string = 1, limit: number | string = 20) {
    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 20;

    const [mentors, total] = await Promise.all([
      this.prisma.mentorProfile.findMany({
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } },
          skills: { select: { name: true } },
          bookings: {
            select: {
              id: true,
              status: true,
              amount: true,
              platformFee: true,
              session: { select: { id: true, status: true } },
            },
          },
        },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.mentorProfile.count(),
    ]);

    const detailed = mentors.map(m => {
      const completedBookings = m.bookings.filter(b => b.status === 'COMPLETED');
      const totalEarnings = completedBookings.reduce((sum, b) => sum + (b.amount - b.platformFee), 0);
      const activeSession = m.bookings.find(b => 
        b.session && ['WAITING', 'ACTIVE'].includes(b.session.status)
      );
      const declinedCount = m.bookings.filter(b => b.status === 'CANCELLED').length;
      const totalRequests = m.bookings.length;

      return {
        id: m.id,
        user: m.user,
        applicationStatus: m.applicationStatus,
        hourlyRate: m.hourlyRate,
        avgRating: m.avgRating,
        isOnline: m.isOnline,
        skills: m.skills.map(s => s.name),
        totalSessions: completedBookings.length,
        totalEarnings,
        declinedCount,
        declineRate: totalRequests > 0 ? Math.round((declinedCount / totalRequests) * 100) : 0,
        totalRequests,
        currentStatus: activeSession ? 'In Session' : m.isOnline ? 'Available' : 'Offline',
        activeSessionId: activeSession?.session?.id || null,
        activeBookingId: activeSession?.id || null,
      };
    });

    return { data: detailed, total, page: pageNum, totalPages: Math.ceil(total / limitNum) };
  }
}

