import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, SPACING, RADIUS, API_URL } from '../../constants';
import { useAuthStore } from '../../store/authStore';
import { router } from 'expo-router';
import ChatPanel from './ChatPanel';
import api from '../../services/api';
import { io, Socket } from 'socket.io-client';

interface LiveKitViewProps {
  token: string;
  url: string;
  sessionId?: string;
  isMock?: boolean;
  startedAt?: string;
  duration?: number;
}

export default function LiveKitView({ token, url, sessionId, isMock, startedAt, duration }: LiveKitViewProps) {
  // If NOT mock mode, native cannot connect to real LiveKit without custom dev client
  if (!isMock) {
    return (
      <View style={styles.fallbackContainer}>
        <Ionicons name="videocam-off" size={64} color={COLORS.textMuted} />
        <Text style={styles.fallbackTitle}>Mobile WebRTC Not Configured</Text>
        <Text style={styles.fallbackSubtitle}>
          The native iOS and Android LiveKit SDKs require a custom dev client.
        </Text>
        <Text style={styles.fallbackSubtitle}>
          Please join this session through the Web interface where WebRTC is activated natively via browser DOM integrations!
        </Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={18} color="#fff" />
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Mock mode — render a functional mock meeting UI with chat
  return <MockMeetingNative sessionId={sessionId} startedAt={startedAt} duration={duration} />;
}

function MockMeetingNative({ sessionId, startedAt, duration }: { sessionId?: string, startedAt?: string, duration?: number }) {
  const [elapsed, setElapsed] = useState(0);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const authToken = useAuthStore((s) => s.token);
  const controlsAnim = useRef(new Animated.Value(0)).current;

  // Connect socket for chat
  useEffect(() => {
    if (!sessionId || !authToken) return;
    const baseUrl = API_URL.replace('/api/v1', '');
    const s = io(baseUrl, {
      auth: { token: authToken },
      transports: ['websocket'],
    });
    s.on('connect', () => {
      s.emit('session:join', { sessionId });
    });
    setSocket(s);
    return () => { s.disconnect(); };
  }, [sessionId, authToken]);

  // Session timer
  useEffect(() => {
    let baseOffset = 0;
    if (startedAt) {
      const started = new Date(startedAt).getTime();
      baseOffset = Math.max(0, Math.floor((Date.now() - started) / 1000));
    }
    setElapsed(baseOffset);

    const interval = setInterval(() => {
      if (startedAt) {
         setElapsed(Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)));
      } else {
         setElapsed((p) => p + 1);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [startedAt]);

  // Handle enforced time limits (grace period of 5 mins)
  useEffect(() => {
      if (duration && elapsed > (duration * 60) + 300) {
          endCall();
      }
  }, [elapsed, duration, endCall]);

  // Animate controls in
  useEffect(() => {
    Animated.timing(controlsAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const endCall = useCallback(async () => {
    try {
      if (sessionId) {
        await api.patch(`/sessions/${sessionId}/end`);
      }
    } catch (e) {
      console.warn('Failed to end session on server:', e);
    }
    router.replace('/(tabs)' as any);
  }, [sessionId]);

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <View style={[styles.liveDot, { backgroundColor: COLORS.warning }]} />
          <Text style={[styles.liveText, { color: COLORS.warning }]}>SIMULATED</Text>
          <Text style={styles.timerText}>{formatTime(elapsed)}</Text>
        </View>
      </View>

      {/* Mock Video Grid */}
      <View style={styles.videoArea}>
        <View style={styles.mockVideoGrid}>
          <View style={styles.mockVideoSlot}>
            <LinearGradient colors={['#2A2A40', '#1A1A2E']} style={styles.mockAvatar}>
              <Ionicons name="person" size={48} color={COLORS.primary} />
              <Text style={styles.mockName}>You</Text>
            </LinearGradient>
            {!isCamOn && (
              <View style={styles.camOffOverlay}>
                <Ionicons name="videocam-off" size={32} color={COLORS.error} />
              </View>
            )}
          </View>
          <View style={styles.mockVideoSlot}>
            <LinearGradient colors={['#1A1A2E', '#2A2A40']} style={styles.mockAvatar}>
              <Ionicons name="person" size={48} color={COLORS.secondary} />
              <Text style={styles.mockName}>Participant</Text>
            </LinearGradient>
          </View>
        </View>
      </View>

      {/* Controls */}
      <Animated.View style={[styles.controlBar, { opacity: controlsAnim }]}>
        <TouchableOpacity
          style={[styles.controlBtn, !isMicOn && styles.controlBtnOff]}
          onPress={() => setIsMicOn(!isMicOn)}
        >
          <Ionicons name={isMicOn ? 'mic' : 'mic-off'} size={22} color={isMicOn ? '#fff' : COLORS.error} />
          <Text style={styles.controlLabel}>Mic</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.controlBtn, !isCamOn && styles.controlBtnOff]}
          onPress={() => setIsCamOn(!isCamOn)}
        >
          <Ionicons name={isCamOn ? 'videocam' : 'videocam-off'} size={22} color={isCamOn ? '#fff' : COLORS.error} />
          <Text style={styles.controlLabel}>Cam</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.controlBtn, chatOpen && styles.controlBtnActive]}
          onPress={() => setChatOpen(!chatOpen)}
        >
          <Ionicons name="chatbubbles-outline" size={22} color={chatOpen ? COLORS.primary : '#fff'} />
          <Text style={styles.controlLabel}>Chat</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.endCallBtn} onPress={endCall}>
          <Ionicons name="call" size={22} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
          <Text style={styles.endCallLabel}>End</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Chat Panel */}
      {sessionId && (
        <ChatPanel
          sessionId={sessionId}
          socket={socket}
          visible={chatOpen}
          onClose={() => setChatOpen(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', position: 'relative' },
  fallbackContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  fallbackTitle: {
    color: COLORS.textPrimary,
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    marginTop: SPACING.md,
    textAlign: 'center',
  },
  fallbackSubtitle: {
    color: COLORS.textMuted,
    fontSize: FONTS.sizes.sm,
    textAlign: 'center',
    marginTop: SPACING.sm,
    lineHeight: 20,
  },
  backBtn: {
    marginTop: SPACING.xl,
    backgroundColor: COLORS.error,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  backBtnText: { color: '#fff', fontWeight: '700' },

  /* Top Bar */
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    paddingTop: 50,
    backgroundColor: 'rgba(17, 17, 22, 0.85)',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
  },
  topBarLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.error,
  },
  liveText: {
    color: COLORS.error,
    fontSize: FONTS.sizes.xs,
    fontWeight: '800',
    letterSpacing: 1,
  },
  timerText: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
  },

  /* Video Area */
  videoArea: { flex: 1, paddingTop: 80 },
  mockVideoGrid: {
    flex: 1,
    flexDirection: 'column',
    gap: 12,
    padding: SPACING.md,
  },
  mockVideoSlot: {
    flex: 1,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#1A1A2E',
  },
  mockAvatar: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mockName: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    marginTop: SPACING.md,
  },
  camOffOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Control Bar */
  controlBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingBottom: 34,
    paddingHorizontal: SPACING.md,
    backgroundColor: 'rgba(17, 17, 22, 0.9)',
  },
  controlBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 64,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  controlBtnOff: {
    backgroundColor: 'rgba(255, 107, 107, 0.15)',
  },
  controlBtnActive: {
    backgroundColor: COLORS.primary + '25',
    borderWidth: 1,
    borderColor: COLORS.primary + '40',
  },
  controlLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    marginTop: 4,
    fontWeight: '600',
  },
  endCallBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 64,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.error,
  },
  endCallLabel: {
    color: '#fff',
    fontSize: 10,
    marginTop: 4,
    fontWeight: '700',
  },
});
