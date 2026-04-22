import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { InterviewsService } from './interviews.service';
import { CurrentUser } from '../common/decorators';

@ApiTags('Interviews')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('interviews')
export class InterviewsController {
  constructor(private interviewsService: InterviewsService) {}

  @Post('start')
  @Throttle({ default: { limit: 5, ttl: 86400000 } })
  @ApiOperation({ summary: 'Start new AI interview' })
  async start(
    @CurrentUser('id') userId: string,
    @Body() body: { category: string; difficulty: string },
  ) {
    return this.interviewsService.start(userId, body);
  }

  @Post(':id/answer')
  @ApiOperation({ summary: 'Submit answer for a question' })
  async submitAnswer(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() body: { order: number; answer: string },
  ) {
    return this.interviewsService.submitAnswer(userId, id, body);
  }

  @Post(':id/complete')
  @ApiOperation({ summary: 'Complete interview and get results' })
  async complete(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.interviewsService.complete(userId, id);
  }

  @Get()
  @ApiOperation({ summary: 'List past interviews' })
  async findAll(
    @CurrentUser('id') userId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.interviewsService.findByUser(userId, page, limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get interview details + answers' })
  async findOne(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.interviewsService.findById(userId, id);
  }
}
