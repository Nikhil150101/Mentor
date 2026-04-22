import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { BookingStatus } from '@prisma/client';

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: { bookingId: string; rating: number; comment?: string; tags?: string[] }) {
    // Verify booking exists and belongs to user
    const booking = await this.prisma.booking.findUnique({
      where: { id: dto.bookingId },
      include: { review: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.userId !== userId) throw new ForbiddenException('Not your booking');
    if (booking.status !== BookingStatus.COMPLETED) throw new ForbiddenException('Session must be completed first');
    if (booking.review) throw new ConflictException('Review already submitted');

    const review = await this.prisma.review.create({
      data: {
        bookingId: dto.bookingId,
        userId,
        rating: dto.rating,
        comment: dto.comment,
        tags: dto.tags || [],
      },
    });

    // Update mentor average rating
    const mentorReviews = await this.prisma.review.findMany({
      where: { booking: { mentorId: booking.mentorId } },
      select: { rating: true },
    });
    const avgRating = mentorReviews.reduce((sum, r) => sum + r.rating, 0) / mentorReviews.length;

    await this.prisma.mentorProfile.update({
      where: { id: booking.mentorId },
      data: { avgRating, totalReviews: mentorReviews.length },
    });

    return review;
  }

  async findByMentor(mentorId: string, page: number | string = 1, limit: number | string = 20) {
    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 20;
    const skip = (pageNum - 1) * limitNum;

    const [data, total] = await Promise.all([
      this.prisma.review.findMany({
        where: { booking: { mentorId } },
        include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.review.count({ where: { booking: { mentorId } } }),
    ]);
    return { data, total, page: pageNum, totalPages: Math.ceil(total / limitNum) };
  }
}
