import {
  Controller, Post, Get, Body, Query, UseGuards, Param,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { PrismaService } from '../prisma';
import { CurrentUser } from '../common/decorators';
import { ConflictException, NotFoundException } from '@nestjs/common';

@ApiTags('Disputes')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('disputes')
export class DisputesController {
  constructor(private prisma: PrismaService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a dispute for a booking' })
  async create(
    @CurrentUser('id') userId: string,
    @Body() body: { bookingId: string; reason: string; description?: string },
  ) {
    // Verify booking belongs to user
    const booking = await this.prisma.booking.findUnique({ where: { id: body.bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.userId !== userId) throw new NotFoundException('Booking not found');

    // Check for existing dispute
    const existing = await this.prisma.dispute.findUnique({ where: { bookingId: body.bookingId } });
    if (existing) throw new ConflictException('A dispute has already been filed for this booking');

    // Update booking status
    await this.prisma.booking.update({
      where: { id: body.bookingId },
      data: { status: 'DISPUTED' },
    });

    return this.prisma.dispute.create({
      data: {
        bookingId: body.bookingId,
        reporterId: userId,
        reason: body.reason,
        description: body.description,
      },
    });
  }

  @Get('my')
  @ApiOperation({ summary: 'Get my disputes' })
  async myDisputes(@CurrentUser('id') userId: string) {
    return this.prisma.dispute.findMany({
      where: { reporterId: userId },
      include: {
        booking: {
          include: {
            mentor: { include: { user: { select: { firstName: true, lastName: true } } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
