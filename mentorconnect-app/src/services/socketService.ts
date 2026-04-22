import { io, Socket } from 'socket.io-client';
import { API_URL } from '../constants';
import { useAuthStore } from '../store/authStore';

let socket: Socket | null = null;
let heartbeatInterval: ReturnType<typeof setInterval> | null = null;

export function getSocket(): Socket | null {
  return socket;
}

export function connectSocket() {
  const token = useAuthStore.getState().token;
  if (!token || socket?.connected) return;

  const baseUrl = API_URL.replace('/api/v1', '');

  socket = io(baseUrl, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });

  socket.on('connect', () => {
    console.log('🔌 Socket connected:', socket?.id);
    startHeartbeat();
  });

  socket.on('disconnect', (reason) => {
    console.log('🔌 Socket disconnected:', reason);
    stopHeartbeat();
  });

  // Real-time notifications
  socket.on('notification:new', (notification) => {
    // Import dynamically to avoid circular deps
    const { useNotificationStore } = require('../store/notificationStore');
    useNotificationStore.getState().addNotification(notification);
  });

  // Session alerts
  socket.on('session:participant-joined', (data) => {
    console.log('👤 Participant joined session:', data.sessionId);
  });

  socket.on('session:participant-left', (data) => {
    console.log('👤 Participant left session:', data.sessionId);
  });

  return socket;
}

export function disconnectSocket() {
  stopHeartbeat();
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

function startHeartbeat() {
  const user = useAuthStore.getState().user;
  if (user?.role !== 'MENTOR') return;

  stopHeartbeat();
  heartbeatInterval = setInterval(() => {
    if (socket?.connected) {
      socket.emit('mentor:heartbeat');
    }
  }, 30000);
}

function stopHeartbeat() {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
    heartbeatInterval = null;
  }
}

export function joinSessionRoom(sessionId: string) {
  socket?.emit('session:join', { sessionId });
}

export function leaveSessionRoom(sessionId: string) {
  socket?.emit('session:leave', { sessionId });
}

export function sendChatMessage(sessionId: string, text: string) {
  socket?.emit('chat:message', { sessionId, text });
}
