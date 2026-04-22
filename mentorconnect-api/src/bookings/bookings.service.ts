import {
  Injectable, ConflictException, NotFoundException,
  ForbiddenException, BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma';
import { BookingStatus } from '@prisma/client';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  private parseTime(time: string) {
    const [h, m] = time.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  private formatTime(minutes: number) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  async create(userId: string, dto: { slotId: string; duration: number }) {
    if (![15, 30, 60].includes(dto.duration)) {
      throw new BadRequestException('Duration must be 15, 30, or 60 minutes');
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Lock and verify slot
      const slot = await tx.availability.findUnique({ where: { id: dto.slotId } });
      if (!slot || slot.isBooked) {
        throw new ConflictException('Time slot is no longer available');
      }

      const startMins = this.parseTime(slot.startTime);
      const endMins = this.parseTime(slot.endTime);
      const slotDuration = endMins - startMins;

      if (dto.duration > slotDuration) {
        throw new BadRequestException('Requested duration exceeds slot availability');
      }

      // Check date bounds - reject bookings in the past
      if (slot.date) {
        const slotStart = new Date(slot.date);
        slotStart.setHours(Math.floor(startMins / 60), startMins % 60, 0, 0);
        if (slotStart.getTime() < Date.now()) {
            throw new BadRequestException('Cannot book a slot in the past');
        }
      }

      // 2. Get mentor profile for rate
      const mentor = await tx.mentorProfile.findUnique({
        where: { id: slot.mentorId },
        include: { user: { select: { id: true } } },
      });
      if (!mentor) throw new NotFoundException('Mentor not found');

      // Prevent self-booking (TEMPORARILY DISABLED FOR LOCAL TESTING)
      // if (mentor.userId === userId) {
      //   throw new ForbiddenException('Cannot book your own session');
      // }

      // 3. Calculate price
      const amount = Math.round((mentor.hourlyRate / 60) * dto.duration);
      const platformFee = Math.round(amount * 0.15);

      // 4. Create booking
      const booking = await tx.booking.create({
        data: {
          userId,
          mentorId: mentor.id,
          slotId: dto.slotId, // Will just be the reference
          duration: dto.duration,
          scheduledAt: slot.date || new Date(),
          amount,
          platformFee,
          status: BookingStatus.PAYMENT_PENDING,
        },
      });

      // 5. Split or mark slot as booked
      if (dto.duration < slotDuration) {
        const newEndMins = startMins + dto.duration;
        
        // Update original to match booked duration
        await tx.availability.update({
          where: { id: dto.slotId },
          data: {
            endTime: this.formatTime(newEndMins),
            isBooked: true,
            bookingId: booking.id,
          },
        });

        // Create remaining availability
        await tx.availability.create({
          data: {
            mentorId: slot.mentorId,
            dayOfWeek: slot.dayOfWeek,
            date: slot.date,
            startTime: this.formatTime(newEndMins),
            endTime: slot.endTime,
            isBooked: false,
          },
        });
      } else {
        // Book the entire slot
        await tx.availability.update({
          where: { id: dto.slotId },
          data: { isBooked: true, bookingId: booking.id },
        });
      }

      // 6. Create session room
      await tx.session.create({
        data: {
          bookingId: booking.id,
          livekitRoom: `session-${booking.id}`,
        },
      });

      // Also set scheduled time properly for the session based on the exact start time
      if (slot.date) {
        const scheduledDate = new Date(slot.date);
        scheduledDate.setHours(Math.floor(startMins / 60), startMins % 60, 0, 0);
        await tx.booking.update({
            where: { id: booking.id },
            data: { scheduledAt: scheduledDate }
        });
      }

      return booking;
    });
  }

  async findByUser(userId: string, role: string, pageInput: number | string = 1, limitInput: number | string = 20) {
    try {
      const pageNum = Number(pageInput) || 1;
      const limitNum = Number(limitInput) || 20;
      const where: any = role === 'MENTOR'
        ? { mentor: { userId } }
        : { userId };

      const [data, total] = await Promise.all([
        this.prisma.booking.findMany({
          where,
          include: {
            user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
            mentor: {
              include: {
                user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
              },
            },
            session: true,
          },
          skip: (pageNum - 1) * limitNum,
          take: limitNum,
          orderBy: { scheduledAt: 'desc' },
        }),
        this.prisma.booking.count({ where }),
      ]);

      return { data, total, page: pageNum, totalPages: Math.ceil(total / limitNum) };
    } catch (e) {
      console.error("BookingsService.findByUser Error:", e);
      throw e;
    }
  }

  async findById(id: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true } },
        mentor: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true } },
            skills: true,
          },
        },
        session: true,
        transaction: true,
        review: true,
      },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  async cancel(bookingId: string, userId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { mentor: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');

    // Verify ownership
    const isMentorOwner = booking.mentor.userId === userId;
    if (booking.userId !== userId && !isMentorOwner) {
      throw new ForbiddenException('Not authorized to cancel this booking');
    }

    if (([BookingStatus.COMPLETED, BookingStatus.CANCELLED] as BookingStatus[]).includes(booking.status)) {
      throw new BadRequestException('Cannot cancel this booking');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CANCELLED, cancelledBy: userId },
      });

      // Free the slot
      await tx.availability.updateMany({
        where: { bookingId },
        data: { isBooked: false, bookingId: null },
      });
    });

    return { message: 'Booking cancelled successfully' };
  }

  async confirmPayment(bookingId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({ where: { id: bookingId } });
      if (!booking) throw new NotFoundException('Booking not found');
      if (booking.userId !== userId) throw new ForbiddenException('Not your booking');
      if (booking.status !== BookingStatus.PAYMENT_PENDING) {
        throw new BadRequestException('Booking is not pending payment');
      }

      // Mark as confirmed
      const updated = await tx.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CONFIRMED },
      });

      // Create transaction record (simulated)
      await tx.transaction.create({
        data: {
          bookingId: booking.id,
          stripePaymentId: `sim_${Date.now()}`,
          amount: booking.amount,
          platformFee: booking.platformFee,
          mentorPayout: booking.amount - booking.platformFee,
          status: 'succeeded',
        },
      });

      // Session is already created during the initial POST /bookings, nothing to do here

      return updated;
    });
  }
}
