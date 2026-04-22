import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { CurrentUser } from '../common/decorators';

@ApiTags('Reviews')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('reviews')
export class ReviewsController {
  constructor(private reviewsService: ReviewsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit review for completed session' })
  async create(
    @CurrentUser('id') userId: string,
    @Body() body: { bookingId: string; rating: number; comment?: string; tags?: string[] },
  ) {
    return this.reviewsService.create(userId, body);
  }

  @Get('mentor/:mentorId')
  @ApiOperation({ summary: 'Get mentor reviews' })
  async findByMentor(
    @Param('mentorId') mentorId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.reviewsService.findByMentor(mentorId, page, limit);
  }
}
