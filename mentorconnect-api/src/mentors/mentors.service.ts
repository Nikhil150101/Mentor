import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { MentorApplicationStatus, Role } from '@prisma/client';

@Injectable()
export class MentorsService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: {
    category?: string;
    skill?: string;
    minRating?: number;
    maxRate?: number;
    isOnline?: boolean;
    page?: number;
    limit?: number;
  }) {
    const category = query.category;
    const skill = query.skill;
    const minRating = query.minRating ? Number(query.minRating) : undefined;
    const maxRate = query.maxRate ? Number(query.maxRate) : undefined;
    const isOnline = query.isOnline !== undefined ? String(query.isOnline) === 'true' : undefined;
    const page = query.page ? Number(query.page) : 1;
    const limit = query.limit ? Number(query.limit) : 20;

    const where: any = {
      applicationStatus: MentorApplicationStatus.APPROVED,
      user: { isSuspended: false },
    };

    if (isOnline !== undefined) where.isOnline = isOnline;
    if (minRating) where.avgRating = { gte: minRating };
    if (maxRate) where.hourlyRate = { lte: maxRate };
    if (category || skill) {
      where.skills = {
        some: {
          ...(category && { category }),
          ...(skill && { name: { contains: skill, mode: 'insensitive' } }),
        },
      };
    }

    const [mentors, total] = await Promise.all([
      this.prisma.mentorProfile.findMany({
        where,
        include: {
          user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
          skills: { select: { id: true, name: true, category: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ isOnline: 'desc' }, { avgRating: 'desc' }],
      }),
      this.prisma.mentorProfile.count({ where }),
    ]);

    return { data: mentors, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findById(id: string) {
    const mentor = await this.prisma.mentorProfile.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true } },
        skills: true,
      },
    });
    if (!mentor) throw new NotFoundException('Mentor not found');
    return mentor;
  }

  async getMyStats(userId: string) {
    const mentor = await this.prisma.mentorProfile.findUnique({ where: { userId } });
    if (!mentor) throw new ForbiddenException('Mentor profile not found');

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [earningsResult, sessionsToday, hoursResult] = await Promise.all([
      this.prisma.transaction.aggregate({
        _sum: { mentorPayout: true },
        where: {
          status: 'succeeded',
          booking: { mentorId: mentor.id },
        },
      }),
      this.prisma.booking.count({
        where: {
          mentorId: mentor.id,
          scheduledAt: { gte: todayStart },
          status: { in: ['CONFIRMED', 'PAYMENT_PENDING'] },
        },
      }),
      this.prisma.booking.aggregate({
        _sum: { duration: true },
        where: {
          mentorId: mentor.id,
          status: 'COMPLETED',
        },
      }),
    ]);

    const totalMinutes = hoursResult._sum.duration || 0;
    const hoursTaught = Math.floor(totalMinutes / 60);

    return {
      sessionsToday,
      earnings: earningsResult._sum.mentorPayout || 0,
      avgRating: mentor.avgRating,
      hoursTaught,
    };
  }

  async getAvailability(mentorId: string, date?: string) {
    const where: any = { mentorId, isBooked: false };
    if (date) {
      const parsedDate = new Date(date);
      where.OR = [
        { date: parsedDate },
        { date: null, dayOfWeek: parsedDate.getDay() }
      ];
    }
    return this.prisma.availability.findMany({ where, orderBy: { startTime: 'asc' } });
  }

  async getMyAvailability(userId: string) {
    const mentor = await this.prisma.mentorProfile.findUnique({ where: { userId } });
    if (!mentor) throw new ForbiddenException('Mentor profile not found');
    return this.prisma.availability.findMany({ 
      where: { mentorId: mentor.id }, 
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] 
    });
  }

  private parseTime(time: string) {
    const [h, m] = time.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  async setAvailability(userId: string, slots: { dayOfWeek?: number; date?: string; startTime: string; endTime: string }[]) {
    const mentor = await this.prisma.mentorProfile.findUnique({ 
      where: { userId },
      include: { availability: true }
    });
    if (!mentor) throw new ForbiddenException('Mentor profile not found');

    // Reject overlapping slots
    const existing = mentor.availability;
    for (const slot of slots) {
      const startMins = this.parseTime(slot.startTime);
      const endMins = this.parseTime(slot.endTime);
      
      if (startMins >= endMins) {
        throw new BadRequestException(`Start time ${slot.startTime} must be before end time ${slot.endTime}`);
      }
      
      const overlap = existing.some(ex => {
        const exStartMins = this.parseTime(ex.startTime);
        const exEndMins = this.parseTime(ex.endTime);
        const timesOverlap = startMins < exEndMins && exStartMins < endMins;

        if (!timesOverlap) return false;

        if (slot.date && ex.date) {
            return new Date(slot.date).getTime() === ex.date.getTime();
        }
        if (slot.dayOfWeek !== undefined && ex.dayOfWeek !== null) {
            return slot.dayOfWeek === ex.dayOfWeek;
        }
        return false;
      });

      if (overlap) {
        throw new BadRequestException(`Overlapping availability detected for ${slot.startTime}-${slot.endTime}`);
      }
    }

    const data = slots.map((slot) => ({
      mentorId: mentor.id,
      dayOfWeek: slot.dayOfWeek,
      date: slot.date ? new Date(slot.date) : undefined,
      startTime: slot.startTime,
      endTime: slot.endTime,
    }));

    return this.prisma.availability.createMany({ data });
  }

  async removeAvailability(userId: string, slotId: string) {
    const mentor = await this.prisma.mentorProfile.findUnique({ where: { userId } });
    if (!mentor) throw new ForbiddenException('Mentor profile not found');

    const slot = await this.prisma.availability.findUnique({ where: { id: slotId } });
    if (!slot || slot.mentorId !== mentor.id) throw new NotFoundException('Slot not found');
    if (slot.isBooked) throw new ForbiddenException('Cannot delete a booked slot');

    return this.prisma.availability.delete({ where: { id: slotId } });
  }

  async apply(userId: string, data: { bio: string; hourlyRate: number; skills: { name: string; category: string }[] }) {
    const existing = await this.prisma.mentorProfile.findUnique({ where: { userId } });
    if (existing) throw new ForbiddenException('Mentor application already exists');

    // Update user role to MENTOR
    await this.prisma.user.update({
      where: { id: userId },
      data: { role: Role.MENTOR },
    });

    return this.prisma.mentorProfile.create({
      data: {
        userId,
        bio: data.bio,
        hourlyRate: data.hourlyRate,
        applicationStatus: MentorApplicationStatus.APPROVED,
        skills: {
          create: data.skills,
        },
      },
      include: { skills: true },
    });
  }

  async updateProfile(userId: string, data: { bio?: string; hourlyRate?: number }) {
    const mentor = await this.prisma.mentorProfile.findUnique({ where: { userId } });
    if (!mentor) throw new NotFoundException('Mentor profile not found');
    return this.prisma.mentorProfile.update({
      where: { id: mentor.id },
      data,
    });
  }

  async toggleOnlineStatus(userId: string) {
    const mentor = await this.prisma.mentorProfile.findUnique({ where: { userId } });
    if (!mentor) throw new NotFoundException('Mentor profile not found');
    return this.prisma.mentorProfile.update({
      where: { id: mentor.id },
      data: { isOnline: !mentor.isOnline },
    });
  }

  // ── Smart Matching: Recommendations ───────────────────
  async getRecommendations(userId: string, limit = 5) {
    // 1. Get user interests and past session categories
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { interests: true },
    });

    const pastBookings = await this.prisma.booking.findMany({
      where: { userId, status: 'COMPLETED' },
      include: {
        mentor: {
          include: { skills: { select: { category: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    // 2. Extract preferred categories from interests + past sessions
    const categoryScores = new Map<string, number>();
    (user?.interests || []).forEach((interest) => {
      categoryScores.set(interest, (categoryScores.get(interest) || 0) + 3);
    });
    pastBookings.forEach((b) => {
      b.mentor.skills.forEach((s) => {
        categoryScores.set(s.category, (categoryScores.get(s.category) || 0) + 1);
      });
    });

    // 3. Get mentors excluding those already booked with
    const pastMentorIds = [...new Set(pastBookings.map((b) => b.mentorId))];
    const topCategories = [...categoryScores.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([cat]) => cat);

    const where: any = {
      applicationStatus: 'APPROVED',
      user: { isSuspended: false, id: { not: userId } },
    };

    // Prefer mentors in matching categories, but fallback to all
    const mentors = await this.prisma.mentorProfile.findMany({
      where: {
        ...where,
        ...(topCategories.length > 0
          ? { skills: { some: { category: { in: topCategories } } } }
          : {}),
      },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        skills: { select: { id: true, name: true, category: true } },
      },
      orderBy: [{ isOnline: 'desc' }, { avgRating: 'desc' }, { totalSessions: 'desc' }],
      take: limit * 2, // fetch extra for scoring
    });

    // 4. Score and rank
    const scored = mentors.map((m) => {
      let score = 0;
      // Rating weight (40%)
      score += (m.avgRating / 5) * 40;
      // Online bonus (20%)
      if (m.isOnline) score += 20;
      // Category match (25%)
      const categoryMatch = m.skills.some((s) => topCategories.includes(s.category));
      if (categoryMatch) score += 25;
      // Session count trust (15%)
      score += Math.min(m.totalSessions / 20, 1) * 15;
      // Avoid recommending same mentors they've already used heavily
      if (pastMentorIds.includes(m.id)) score -= 10;
      return { ...m, matchScore: Math.round(score) };
    });

    scored.sort((a, b) => b.matchScore - a.matchScore);
    return scored.slice(0, limit);
  }

  // ── Instant Call: Best Available Mentor ────────────────
  async getBestAvailableMentor(userId: string, category?: string) {
    const where: any = {
      applicationStatus: 'APPROVED',
      isOnline: true,
      user: { isSuspended: false, id: { not: userId } },
    };
    if (category) {
      where.skills = { some: { category } };
    }

    const mentor = await this.prisma.mentorProfile.findFirst({
      where,
      include: {
        user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        skills: { select: { id: true, name: true, category: true } },
      },
      orderBy: [{ avgRating: 'desc' }, { totalSessions: 'desc' }],
    });

    if (!mentor) {
      throw new NotFoundException('No mentors available right now. Please try again later.');
    }

    return { ...mentor, isInstantCall: true };
  }
}

