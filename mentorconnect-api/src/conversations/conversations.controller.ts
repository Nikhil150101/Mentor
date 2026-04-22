import {
  Controller, Get, Post, Body, Param, UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PrismaService } from '../prisma';
import { CurrentUser } from '../common/decorators';
import { SessionsGateway } from '../sessions/sessions.gateway';

@ApiTags('Conversations')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('conversations')
export class ConversationsController {
  constructor(
    private prisma: PrismaService,
    private gateway: SessionsGateway,
  ) {}

  @Get('with/:userId')
  @ApiOperation({ summary: 'Get conversation with a user' })
  async getConversation(
    @CurrentUser('id') myId: string,
    @Param('userId') otherId: string,
  ) {
    // Find existing conversation between these two users
    const conversation = await this.prisma.conversation.findFirst({
      where: {
        participants: { every: { userId: { in: [myId, otherId] } } },
      },
      include: {
        messages: { orderBy: { createdAt: 'asc' }, take: 100 },
        participants: {
          include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
        },
      },
    });
    if (!conversation) return null;
    return conversation;
  }

  @Post('message')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Send a direct message' })
  async sendMessage(
    @CurrentUser('id') senderId: string,
    @Body() body: { recipientId: string; content: string; conversationId?: string },
  ) {
    let conversationId = body.conversationId;

    // Create conversation if doesn't exist
    if (!conversationId) {
      const existing = await this.prisma.conversation.findFirst({
        where: {
          participants: {
            every: { userId: { in: [senderId, body.recipientId] } },
          },
        },
      });

      if (existing) {
        conversationId = existing.id;
      } else {
        const conv = await this.prisma.conversation.create({
          data: {
            participants: {
              create: [
                { userId: senderId },
                { userId: body.recipientId },
              ],
            },
          },
        });
        conversationId = conv.id;
      }
    }

    // Create message
    const message = await this.prisma.directMessage.create({
      data: {
        conversationId,
        senderId,
        content: body.content,
      },
    });

    // Update conversation timestamp
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    // Push real-time to recipient
    this.gateway.sendToUser(body.recipientId, 'dm:message', {
      ...message,
      conversationId,
    });

    return { ...message, conversationId };
  }

  @Get()
  @ApiOperation({ summary: 'List my conversations' })
  async listConversations(@CurrentUser('id') userId: string) {
    return this.prisma.conversation.findMany({
      where: { participants: { some: { userId } } },
      include: {
        participants: {
          include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
        },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }
  @Get(':id')
  @ApiOperation({ summary: 'Get conversation by ID with messages' })
  async getById(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.prisma.conversation.findFirst({
      where: {
        id,
        participants: { some: { userId } },
      },
      include: {
        participants: {
          include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
        },
        messages: { orderBy: { createdAt: 'asc' }, take: 200 },
      },
    });
  }
}
