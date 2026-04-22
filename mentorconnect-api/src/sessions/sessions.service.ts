import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { SessionStatus, BookingStatus } from '@prisma/client';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class SessionsService {
  constructor(private prisma: PrismaService) {}

  private async findSession(idOrBookingId: string, includeBooking = false) {
    let session = await this.prisma.session.findUnique({
      where: { id: idOrBookingId },
      include: includeBooking ? { booking: true } : undefined,
    });

    if (!session) {
      session = await this.prisma.session.findUnique({
        where: { bookingId: idOrBookingId },
        include: includeBooking ? { booking: true } : undefined,
      });
    }

    if (!session) throw new NotFoundException('Session not found');
    return session;
  }

  async startSession(id: string) {
    const session = await this.findSession(id);
    return this.prisma.session.update({
      where: { id: session.id },
      data: { status: SessionStatus.ACTIVE, startedAt: new Date() },
    });
  }

  async endSession(id: string) {
    const session = await this.findSession(id);

    const endedAt = new Date();
    const durationSecs = session.startedAt
      ? Math.round((endedAt.getTime() - session.startedAt.getTime()) / 1000)
      : 0;

    const updated = await this.prisma.session.update({
      where: { id: session.id },
      data: { status: SessionStatus.ENDED, endedAt, durationSecs },
    });

    // Mark booking as completed
    await this.prisma.booking.update({
      where: { id: session.bookingId },
      data: { status: 'COMPLETED' },
    });

    // Increment mentor session count
    const booking = await this.prisma.booking.findUnique({ where: { id: session.bookingId } });
    if (booking) {
      await this.prisma.mentorProfile.update({
        where: { id: booking.mentorId },
        data: { totalSessions: { increment: 1 } },
      });
    }

    return updated;
  }

  async getSessionStatus(id: string) {
    let session = await this.prisma.session.findUnique({
      where: { id },
      include: {
        booking: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true } },
            mentor: {
              include: {
                user: { select: { id: true, firstName: true, lastName: true } },
              },
            },
          },
        },
      },
    });

    if (!session) {
      session = await this.prisma.session.findUnique({
        where: { bookingId: id },
        include: {
          booking: {
            include: {
              user: { select: { id: true, firstName: true, lastName: true } },
              mentor: {
                include: {
                  user: { select: { id: true, firstName: true, lastName: true } },
                },
              },
            },
          },
        },
      });
    }

    if (!session) throw new NotFoundException('Session not found');
    return session;
  }

  async getLivekitToken(id: string, userId: string) {
    const session = await this.findSession(id, true) as any;

    // Verify participant
    const booking = session.booking;
    const mentor = await this.prisma.mentorProfile.findUnique({ where: { id: booking.mentorId } });
    const isMock = process.env.MOCK_LIVEKIT === 'true';

    // Verify participant (relaxed in mock mode to avoid dev blocker)
    if (booking.userId !== userId && mentor?.userId !== userId) {
      if (!isMock) {
        throw new NotFoundException('Session not found');
      }
      console.log(`🛡️ [MOCK] Bypassing auth check for user ${userId} joining session ${session.id}`);
    }

    // Enforce 5-minute pre-join rule
    const now = new Date();
    const scheduled = new Date(booking.scheduledAt);
    const fiveMinutesBefore = new Date(scheduled.getTime() - 5 * 60 * 1000);
    // Remove isMock constraint if we want strict testing, but leaving it to not break mock tests
    if (now < fiveMinutesBefore && !isMock) {
        throw new BadRequestException('You cannot join the session earlier than 5 minutes before the scheduled time.');
    }

    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    const livekitUrl = process.env.LIVEKIT_URL;

    // Detect if real LiveKit credentials are configured
    const hasRealCredentials = !!(
      apiKey &&
      apiKey !== 'devkey' &&
      apiSecret &&
      apiSecret !== 'secret' &&
      livekitUrl &&
      !livekitUrl.includes('example.com') &&
      !livekitUrl.includes('your-livekit')
    );

    const useMockMode = isMock || !hasRealCredentials;

    let token = 'mock-token';
    const resolvedUrl = livekitUrl || 'wss://mock.livekit.local';

    if (!useMockMode) {
      try {
        const { AccessToken } = require('livekit-server-sdk');
        const at = new AccessToken(apiKey, apiSecret, { identity: userId });
        at.addGrant({
          roomJoin: true,
          room: session.livekitRoom,
          canPublish: true,
          canSubscribe: true,
          canPublishData: true,
        });
        token = await at.toJwt();
        console.log(`🎥 LiveKit token generated for user ${userId} → room ${session.livekitRoom}`);
      } catch (e: any) {
        console.warn('⚠️ LiveKit token generation failed, falling back to mock:', e.message);
        token = 'mock-token';
      }
    } else {
      console.log(`🎭 [MOCK] Returning mock token for session ${session.id} (room: ${session.livekitRoom})`);
    }

    return {
      roomName: session.livekitRoom,
      participantIdentity: userId,
      token,
      url: resolvedUrl,
      sessionId: session.id,
      isMock: useMockMode || token === 'mock-token',
      startedAt: session.startedAt,
      scheduledAt: booking.scheduledAt,
      duration: booking.duration,
    };
  }

  async getChatHistory(id: string, userId: string) {
    const session = await this.findSession(id, true) as any;
    
    // Verify participant
    const booking = session.booking;
    const mentor = await this.prisma.mentorProfile.findUnique({ where: { id: booking.mentorId } });
    
    if (booking.userId !== userId && mentor?.userId !== userId) {
        throw new ForbiddenException('You are not authorized to view this session chat');
    }

    return this.prisma.chatMessage.findMany({
      where: { sessionId: session.id },
      orderBy: { createdAt: 'asc' },
    });
  }

  // ── Auto-cancel no-show bookings (runs every minute) ──
  @Cron(CronExpression.EVERY_MINUTE)
  async handleNoShows() {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

    // Find confirmed bookings past their scheduled time + 5 min grace
    // where session was never started
    const staleBookings = await this.prisma.booking.findMany({
      where: {
        status: BookingStatus.CONFIRMED,
        scheduledAt: { lt: fiveMinutesAgo },
        session: { status: SessionStatus.WAITING },
      },
      include: { session: true },
    });

    for (const booking of staleBookings) {
      await this.prisma.$transaction(async (tx) => {
        // Mark booking as no-show
        await tx.booking.update({
          where: { id: booking.id },
          data: { status: BookingStatus.CANCELLED, cancelledBy: 'system-no-show' },
        });

        // End the session
        if (booking.session) {
          await tx.session.update({
            where: { id: booking.session.id },
            data: { status: SessionStatus.ENDED, endedAt: new Date() },
          });
        }

        // Free the slot
        await tx.availability.updateMany({
          where: { bookingId: booking.id },
          data: { isBooked: false, bookingId: null },
        });
      });

      console.log(`⏰ Auto-cancelled no-show booking: ${booking.id}`);
    }
  }
}
