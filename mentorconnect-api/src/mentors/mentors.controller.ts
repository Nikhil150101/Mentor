import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { MentorsService } from './mentors.service';
import { CurrentUser, Roles } from '../common/decorators';
import { RolesGuard } from '../common/guards';
import { Role } from '@prisma/client';

@ApiTags('Mentors')
@Controller('mentors')
export class MentorsController {
  constructor(private mentorsService: MentorsService) {}

  @Get()
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List mentors (filterable, paginated)' })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'skill', required: false })
  @ApiQuery({ name: 'minRating', required: false })
  @ApiQuery({ name: 'maxRate', required: false })
  @ApiQuery({ name: 'isOnline', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  async findAll(@Query() query: any) {
    return this.mentorsService.findAll(query);
  }

  @Get('recommended')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get AI-recommended mentors for current user' })
  async getRecommended(@CurrentUser('id') userId: string, @Query('limit') limit?: number) {
    return this.mentorsService.getRecommendations(userId, limit ? Number(limit) : 5);
  }

  @Get('instant-call')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get best available mentor for instant call' })
  @ApiQuery({ name: 'category', required: false })
  async getInstantCall(
    @CurrentUser('id') userId: string,
    @Query('category') category?: string,
  ) {
    return this.mentorsService.getBestAvailableMentor(userId, category);
  }

  @Get(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get mentor profile by ID' })
  async findOne(@Param('id') id: string) {
    return this.mentorsService.findById(id);
  }

  @Get('me/stats')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.MENTOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get dashboard stats for current mentor' })
  async getMyStats(@CurrentUser('id') userId: string) {
    return this.mentorsService.getMyStats(userId);
  }

  @Get('me/availability')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.MENTOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current mentor availability slots' })
  async getMyAvailability(@CurrentUser('id') userId: string) {
    return this.mentorsService.getMyAvailability(userId);
  }

  @Get(':id/availability')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get mentor availability' })
  @ApiQuery({ name: 'date', required: false })
  async getAvailability(@Param('id') id: string, @Query('date') date?: string) {
    return this.mentorsService.getAvailability(id, date);
  }

  @Post('apply')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Apply to become a mentor' })
  async apply(
    @CurrentUser('id') userId: string,
    @Body() body: { bio: string; hourlyRate: number; skills: { name: string; category: string }[] },
  ) {
    return this.mentorsService.apply(userId, body);
  }

  @Post('availability')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.MENTOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Set availability slots' })
  async setAvailability(
    @CurrentUser('id') userId: string,
    @Body() body: { slots: { dayOfWeek?: number; date?: string; startTime: string; endTime: string }[] },
  ) {
    return this.mentorsService.setAvailability(userId, body.slots);
  }

  @Delete('availability/:slotId')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.MENTOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove availability slot' })
  async removeAvailability(
    @CurrentUser('id') userId: string,
    @Param('slotId') slotId: string,
  ) {
    return this.mentorsService.removeAvailability(userId, slotId);
  }

  @Patch('profile')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.MENTOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update mentor profile' })
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() body: { bio?: string; hourlyRate?: number },
  ) {
    return this.mentorsService.updateProfile(userId, body);
  }

  @Patch('online-status')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.MENTOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle online/offline status' })
  async toggleOnline(@CurrentUser('id') userId: string) {
    return this.mentorsService.toggleOnlineStatus(userId);
  }
}
