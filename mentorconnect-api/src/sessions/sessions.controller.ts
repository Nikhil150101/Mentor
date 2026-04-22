import { Controller, Post, Patch, Get, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { SessionsService } from './sessions.service';
import { CurrentUser, Roles } from '../common/decorators';
import { RolesGuard } from '../common/guards';
import { Role } from '@prisma/client';

@ApiTags('Sessions')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('sessions')
export class SessionsController {
  constructor(private sessionsService: SessionsService) {}

  @Post(':bookingId/token')
  @ApiOperation({ summary: 'Get LiveKit join token for a session' })
  async getToken(
    @Param('bookingId') bookingId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.sessionsService.getLivekitToken(bookingId, userId);
  }

  @Patch(':id/start')
  @ApiOperation({ summary: 'Mark session as started' })
  async start(@Param('id') id: string) {
    return this.sessionsService.startSession(id);
  }

  @Patch(':id/end')
  @ApiOperation({ summary: 'End session' })
  async end(@Param('id') id: string) {
    return this.sessionsService.endSession(id);
  }

  @Get(':sessionId/messages')
  @ApiOperation({ summary: 'Get chat history for a session' })
  async getMessages(
    @Param('sessionId') sessionId: string,
    @CurrentUser('id') userId: string
  ) {
    return this.sessionsService.getChatHistory(sessionId, userId);
  }

  @Get(':sessionId/status')
  @ApiOperation({ summary: 'Get session status with participant info' })
  async getStatus(@Param('sessionId') sessionId: string) {
    return this.sessionsService.getSessionStatus(sessionId);
  }

  @Post(':bookingId/admin-token')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Generate admin token to join any session' })
  async getAdminToken(
    @Param('bookingId') bookingId: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.sessionsService.getLivekitToken(bookingId, adminId);
  }
}
