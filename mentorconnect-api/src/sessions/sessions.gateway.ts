import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/',
})
@Injectable()
export class SessionsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private connectedUsers: Map<string, string> = new Map(); // socketId -> userId

  constructor(
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token || client.handshake.headers?.authorization?.replace('Bearer ', '');
      if (!token) {
        client.disconnect();
        return;
      }
      const payload = this.jwtService.verify(token);
      this.connectedUsers.set(client.id, payload.sub);
      client.join(`user:${payload.sub}`);
      console.log(`🔌 User ${payload.sub} connected (socket: ${client.id})`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = this.connectedUsers.get(client.id);
    if (userId) {
      this.connectedUsers.delete(client.id);
      console.log(`🔌 User ${userId} disconnected`);
    }
  }

  @SubscribeMessage('session:join')
  async handleJoinSession(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string },
  ) {
    client.join(`session:${data.sessionId}`);
    const userId = this.connectedUsers.get(client.id);

    // Notify other participant
    client.to(`session:${data.sessionId}`).emit('session:participant-joined', {
      userId,
      sessionId: data.sessionId,
    });

    return { event: 'session:joined', data: { sessionId: data.sessionId } };
  }

  @SubscribeMessage('session:leave')
  async handleLeaveSession(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string },
  ) {
    client.leave(`session:${data.sessionId}`);
    const userId = this.connectedUsers.get(client.id);

    client.to(`session:${data.sessionId}`).emit('session:participant-left', {
      userId,
      sessionId: data.sessionId,
    });
  }

  @SubscribeMessage('chat:message')
  async handleChatMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string; text: string },
  ) {
    const userId = this.connectedUsers.get(client.id);
    if (!userId) return;

    // Persist message
    const message = await this.prisma.chatMessage.create({
      data: {
        sessionId: data.sessionId,
        senderId: userId,
        content: data.text,
      },
    });

    // Broadcast to session room
    this.server.to(`session:${data.sessionId}`).emit('chat:message', {
      id: message.id,
      senderId: userId,
      content: data.text,
      createdAt: message.createdAt,
    });
  }

  @SubscribeMessage('mentor:heartbeat')
  async handleMentorHeartbeat(@ConnectedSocket() client: Socket) {
    const userId = this.connectedUsers.get(client.id);
    if (userId) {
      await this.prisma.mentorProfile.updateMany({
        where: { userId },
        data: { isOnline: true },
      });
    }
  }

  // ── WebRTC Signaling (peer-to-peer relay) ──────
  // These events relay SDP offers/answers and ICE candidates
  // between two participants so they can establish a direct
  // WebRTC connection for video, audio, and screen sharing.

  @SubscribeMessage('webrtc:offer')
  handleWebRTCOffer(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string; offer: any },
  ) {
    client.to(`session:${data.sessionId}`).emit('webrtc:offer', {
      offer: data.offer,
      from: this.connectedUsers.get(client.id),
    });
  }

  @SubscribeMessage('webrtc:answer')
  handleWebRTCAnswer(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string; answer: any },
  ) {
    client.to(`session:${data.sessionId}`).emit('webrtc:answer', {
      answer: data.answer,
      from: this.connectedUsers.get(client.id),
    });
  }

  @SubscribeMessage('webrtc:ice-candidate')
  handleICECandidate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string; candidate: any },
  ) {
    client.to(`session:${data.sessionId}`).emit('webrtc:ice-candidate', {
      candidate: data.candidate,
      from: this.connectedUsers.get(client.id),
    });
  }

  @SubscribeMessage('webrtc:screen-share-started')
  handleScreenShareStarted(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string },
  ) {
    client.to(`session:${data.sessionId}`).emit('webrtc:screen-share-started', {
      from: this.connectedUsers.get(client.id),
    });
  }

  @SubscribeMessage('webrtc:screen-share-stopped')
  handleScreenShareStopped(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string },
  ) {
    client.to(`session:${data.sessionId}`).emit('webrtc:screen-share-stopped', {
      from: this.connectedUsers.get(client.id),
    });
  }

  sendToUser(userId: string, event: string, data: any) {
    this.server.to(`user:${userId}`).emit(event, data);
  }

  sendToSession(sessionId: string, event: string, data: any) {
    this.server.to(`session:${sessionId}`).emit(event, data);
  }
}
