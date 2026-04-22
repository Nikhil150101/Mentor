import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  LiveKitRoom,
  VideoConference,
  RoomAudioRenderer,
  useLocalParticipant,
  useRoomContext,
  useTracks,
  TrackToggle,
  GridLayout,
  ParticipantTile,
  useTrackToggle,
  FocusLayout,
  CarouselLayout,
} from '@livekit/components-react';
import '@livekit/components-styles';
import { Track, RoomEvent } from 'livekit-client';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';
import { useAuthStore } from '../../store/authStore';
import { API_URL } from '../../constants';
import { router } from 'expo-router';
import ChatPanel from './ChatPanel';
import api from '../../services/api';
import { io, Socket } from 'socket.io-client';

interface LiveKitViewProps {
  token: string;
  url: string;
  sessionId?: string;
}

export default function LiveKitView({ token, url, sessionId, isMock }: LiveKitViewProps & { isMock?: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const authToken = useAuthStore((s) => s.token);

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

  if (!token || !url) {
    return (
      <View style={styles.loadingBox}>
        <View style={styles.pulseCircle}>
          <Ionicons name="videocam" size={32} color={COLORS.primary} />
        </View>
        <Text style={styles.loadingTitle}>Connecting to Session</Text>
        <Text style={styles.loadingSubtext}>Setting up secure media relay...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.loadingBox}>
        <View style={[styles.pulseCircle, { backgroundColor: COLORS.error + '20' }]}>
          <Ionicons name="warning" size={36} color={COLORS.error} />
        </View>
        <Text style={styles.errorTitle}>Connection Failed</Text>
        <Text style={styles.errorSubtext}>{error}</Text>
        <TouchableOpacity style={styles.leaveBtn} onPress={() => router.replace('/(tabs)' as any)}>
          <Ionicons name="exit-outline" size={18} color="#fff" />
          <Text style={styles.leaveBtnText}>Leave Session</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (isMock) {
    return (
      <View style={styles.outerContainer}>
        <MockMeetingLayout
          sessionId={sessionId}
          chatOpen={chatOpen}
          setChatOpen={setChatOpen}
          socket={socket}
        />
      </View>
    );
  }

  return (
    <View style={styles.outerContainer}>
      <LiveKitRoom
        video={true}
        audio={true}
        token={token}
        serverUrl={url}
        data-lk-theme="default"
        style={{ flex: 1, backgroundColor: '#000' }}
        onError={(err: any) => {
          console.warn('LiveKit Error:', err);
          setError(err.message);
        }}
        onDisconnected={() => router.replace('/(tabs)' as any)}
      >
        <MeetingLayout
          sessionId={sessionId}
          chatOpen={chatOpen}
          setChatOpen={setChatOpen}
          socket={socket}
        />
        <RoomAudioRenderer />
      </LiveKitRoom>
    </View>
  );
}

// ──────────────────────────────────────────────
// WebRTC-powered meeting (Zoom-like experience)
// Uses Socket.IO for signaling + browser WebRTC for media
// ──────────────────────────────────────────────
const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

// Resilient video wrapper that directly manages a native HTMLVideoElement
// bypassing React Native Web's element rendering which can break srcObject binding.
const WebVideo = ({ stream, isMuted = false, isMirrored = false, objectFit = 'cover' }: { stream: MediaStream | null, isMuted?: boolean, isMirrored?: boolean, objectFit?: string }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  // Create the video element once when the container mounts
  const setContainerRef = useCallback((node: any) => {
    // node might be a React Native Web wrapper — get the actual DOM node
    const domNode = node?.getNode?.() || node;
    containerRef.current = domNode;
    
    if (domNode && !videoElRef.current) {
      const video = document.createElement('video');
      video.autoplay = true;
      video.playsInline = true;
      video.muted = isMuted;
      Object.assign(video.style, {
        width: '100%',
        height: '100%',
        objectFit,
        transform: isMirrored ? 'scaleX(-1)' : 'none',
        borderRadius: '12px',
        backgroundColor: '#000',
      });
      domNode.appendChild(video);
      videoElRef.current = video;
    }
  }, []); // intentionally stable — style updates handled via effect

  // Update styles reactively
  useEffect(() => {
    const video = videoElRef.current;
    if (video) {
      video.muted = isMuted;
      video.style.transform = isMirrored ? 'scaleX(-1)' : 'none';
      video.style.objectFit = objectFit;
    }
  }, [isMuted, isMirrored, objectFit]);

  // Bind/unbind the MediaStream
  useEffect(() => {
    const video = videoElRef.current;
    if (!video) return;

    if (stream) {
      if (video.srcObject !== stream) {
        console.log('[WebVideo] Binding stream with', stream.getTracks().length, 'tracks');
        video.srcObject = stream;
      }
      video.play().catch(() => {});
    } else {
      video.srcObject = null;
    }
  }, [stream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (videoElRef.current) {
        videoElRef.current.srcObject = null;
        videoElRef.current.remove();
        videoElRef.current = null;
      }
    };
  }, []);

  // Use a plain View as the container — the ref callback will inject the real <video>
  return (
    <View
      ref={setContainerRef as any}
      style={{
        width: '100%',
        height: '100%',
        overflow: 'hidden' as any,
        borderRadius: 12,
        backgroundColor: '#000',
      }}
    />
  );
};

function MockMeetingLayout({
  sessionId,
  chatOpen,
  setChatOpen,
  socket,
}: {
  sessionId?: string;
  chatOpen: boolean;
  setChatOpen: (v: boolean) => void;
  socket: Socket | null;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [remoteConnected, setRemoteConnected] = useState(false);
  
  // State-driven streams (React friendly)
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [localScreenStream, setLocalScreenStream] = useState<MediaStream | null>(null);
  const [remoteScreenStream, setRemoteScreenStream] = useState<MediaStream | null>(null);

  const controlsAnim = useRef(new Animated.Value(0)).current;

  // Refs for WebRTC mechanics
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const makingOfferRef = useRef(false);
  const isPoliteRef = useRef(false);
  const isOffererRef = useRef(false);

  // Use a stable ref for tracking currently active streams so closures see the latest
  const latestLocalStreamRef = useRef<MediaStream | null>(null);
  useEffect(() => { latestLocalStreamRef.current = localStream; }, [localStream]);

  // Remote stream ref for building up from ontrack events
  const remoteStreamRef = useRef<MediaStream>(new MediaStream());
  const remoteScreenStreamRef = useRef<MediaStream | null>(null);

  // Helper: attach local media tracks safely
  const attachLocalTracks = useCallback((pc: RTCPeerConnection) => {
    const stream = latestLocalStreamRef.current;
    if (!stream) return;
    const senders = pc.getSenders();
    stream.getTracks().forEach(track => {
      const sender = senders.find(s => s.track?.kind === track.kind);
      if (sender) {
        sender.replaceTrack(track).catch(() => {});
      } else {
        pc.addTrack(track, stream);
      }
    });
  }, []);

  const createPeerConnection = useCallback((asOfferer: boolean) => {
    if (pcRef.current) pcRef.current.close();
    
    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;
    isOffererRef.current = asOfferer;

    pc.onicecandidate = (e) => {
      if (e.candidate && socket && sessionId) {
        socket.emit('webrtc:ice-candidate', { sessionId, candidate: e.candidate.toJSON() });
      }
    };

    pc.oniceconnectionstatechange = () => {
      const state = pc.iceConnectionState;
      console.log('[WebRTC] ICE:', state);
      if (state === 'connected' || state === 'completed') setRemoteConnected(true);
      else if (state === 'disconnected' || state === 'failed') setRemoteConnected(false);
    };

    pc.ontrack = (e) => {
      console.log('[WebRTC] ontrack:', e.track.kind);
      const track = e.track;
      
      // We can distinguish screen from camera by contentHint or by stream grouping.
      // But reliably, screen shares are added later or we use a separate handler.
      // Since we just need camera vs screen, if we get a second video track, it's screen.
      const isVideo = track.kind === 'video';
      const rs = remoteStreamRef.current;
      const existingVideoTracks = rs.getVideoTracks().length;
      
      let isScreen = false;
      // If we already have a camera video track attached and another video arrives, we treat it as screen.
      // Also, our renegotiation screen logic targets transceivers[2]. Let's check sender/transceiver if possible.
      // Better: check if e.streams[0] is different or rely on tracking.
      // Actually, we'll replace the manual transceiver logic with checking M-line index indirectly, OR handle track simply:
      const mid = e.transceiver.mid;
      if (mid === '2' || (isVideo && existingVideoTracks >= 1 && !rs.getTracks().includes(track))) {
        isScreen = true;
      }

      if (mid === '2' || isScreen) {
        // Screen Share Track
        const handleScreenActive = () => {
          remoteScreenStreamRef.current = new MediaStream([track]);
          setRemoteScreenStream(new MediaStream([track]));
          setHasRemoteScreen(true);
        };
        const handleScreenMuted = () => {
          remoteScreenStreamRef.current = null;
          setRemoteScreenStream(null);
          setHasRemoteScreen(false);
        };
        
        if (!track.muted) handleScreenActive();
        track.onunmute = handleScreenActive;
        track.onmute = handleScreenMuted;
        track.onended = handleScreenMuted;
      } else {
        // Camera / Audio
        const updateMainStream = () => {
          rs.getTracks().filter(t => t.kind === track.kind).forEach(t => rs.removeTrack(t));
          rs.addTrack(track);
          setRemoteStream(new MediaStream(rs.getTracks()));
        };
        
        if (!track.muted) updateMainStream();
        track.onunmute = updateMainStream;
      }
    };

    pc.onnegotiationneeded = async () => {
      if (!socket || !sessionId || makingOfferRef.current) return;
      try {
        makingOfferRef.current = true;
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('webrtc:offer', { sessionId, offer: pc.localDescription });
      } catch (err) { } finally {
        makingOfferRef.current = false;
      }
    };

    pendingCandidatesRef.current.forEach(c => pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {}));
    pendingCandidatesRef.current = [];

    return pc;
  }, [socket, sessionId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        setLocalStream(stream);
      } catch (err) {}
    })();
    return () => {
      cancelled = true;
      latestLocalStreamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, []);

  useEffect(() => {
    const pc = pcRef.current;
    if (pc && localStream) attachLocalTracks(pc);
  }, [localStream, attachLocalTracks]);

  useEffect(() => {
    if (!socket || !sessionId) return;
    const onParticipantJoined = () => {
      isPoliteRef.current = false;
      const pc = createPeerConnection(true);
      attachLocalTracks(pc);
      
      // Also pre-create standard transceivers explicitly just to define the SDP layout for the session reliably
      pc.addTransceiver('audio', { direction: 'sendrecv' });
      pc.addTransceiver('video', { direction: 'sendrecv' });
      pc.addTransceiver('video', { direction: 'sendrecv' }); // Reserved for screen
    };

    const onParticipantLeft = () => {
      setRemoteConnected(false);
      setRemoteScreenStream(null);
      setRemoteStream(null);
      remoteStreamRef.current = new MediaStream();
      remoteScreenStreamRef.current = null;
      if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
    };

    const onOffer = async (data: { offer: RTCSessionDescriptionInit }) => {
      isPoliteRef.current = true;
      let pc = pcRef.current;
      if (!pc || pc.signalingState === 'closed') pc = createPeerConnection(false);

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
        attachLocalTracks(pc);
        
        // Before creating answer, make sure transceivers are sendrecv
        pc.getTransceivers().forEach(tr => {
            if (tr.direction === 'recvonly') tr.direction = 'sendrecv';
        });

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc:answer', { sessionId, answer: pc.localDescription });
        console.log('[WebRTC] Sent answer');
      } catch (e) { console.warn('Answer creation failed:', e); }
    };

    const onAnswer = async (data: { answer: RTCSessionDescriptionInit }) => {
      const pc = pcRef.current;
      if (!pc) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
        console.log('[WebRTC] Set remote answer');
      } catch (e) { console.warn('Set remote description failed:', e); }
    };

    const onIceCandidate = async (data: { candidate: RTCIceCandidateInit }) => {
      const pc = pcRef.current;
      if (!pc || !pc.remoteDescription) {
        pendingCandidatesRef.current.push(data.candidate);
        return;
      }
      try {
        await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
      } catch (e) { console.warn('ICE candidate failed:', e); }
    };

    socket.on('session:participant-joined', onParticipantJoined);
    socket.on('session:participant-left', onParticipantLeft);
    socket.on('webrtc:offer', onOffer);
    socket.on('webrtc:answer', onAnswer);
    socket.on('webrtc:ice-candidate', onIceCandidate);

    return () => {
      socket.off('session:participant-joined', onParticipantJoined);
      socket.off('session:participant-left', onParticipantLeft);
      socket.off('webrtc:offer', onOffer);
      socket.off('webrtc:answer', onAnswer);
      socket.off('webrtc:ice-candidate', onIceCandidate);
    };
  }, [socket, sessionId, createPeerConnection, attachLocalTracks]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      pcRef.current?.close();
      pcRef.current = null;
    };
  }, []);

  // Toggle mic physically
  useEffect(() => {
    localStream?.getAudioTracks().forEach(t => { t.enabled = isMicOn; });
  }, [isMicOn, localStream]);

  // Toggle camera physically
  useEffect(() => {
    localStream?.getVideoTracks().forEach(t => { t.enabled = isCamOn; });
  }, [isCamOn, localStream]);

  // ── Toggle Screen Share ──
  const toggleScreenShare = useCallback(async () => {
    if (isScreenSharing) {
      localScreenStream?.getTracks().forEach(t => t.stop());
      setLocalScreenStream(null);
      setIsScreenSharing(false);

      const pc = pcRef.current;
      if (pc) {
          const senders = pc.getSenders();
          localScreenStream?.getTracks().forEach(t => {
            const sender = senders.find(s => s.track === t);
            if (sender) pc.removeTrack(sender);
          });
      }
    } else {
      try {
        const stream = await (navigator.mediaDevices as any).getDisplayMedia({
          video: { cursor: 'always' },
          audio: false,
        });
        setLocalScreenStream(stream);

        const pc = pcRef.current;
        if (pc) {
          stream.getTracks().forEach(t => pc.addTrack(t, stream));
        }

        stream.getVideoTracks()[0].onended = async () => {
          setLocalScreenStream(null);
          setIsScreenSharing(false);
          if (pcRef.current) {
             const track = stream.getVideoTracks()[0];
             const sender = pcRef.current.getSenders().find(s => s.track === track);
             if (sender) pcRef.current.removeTrack(sender);
          }
        };
        setIsScreenSharing(true);
      } catch (err) { }
    }
  }, [isScreenSharing, localScreenStream]);

  // Timer
  useEffect(() => {
    const interval = setInterval(() => setElapsed((p) => p + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    Animated.timing(controlsAnim, {
      toValue: 1, duration: 500, useNativeDriver: true,
    }).start();
  }, []);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const endCall = useCallback(async () => {
    localStream?.getTracks().forEach(t => t.stop());
    localScreenStream?.getTracks().forEach(t => t.stop());
    pcRef.current?.close();
    pcRef.current = null;
    socket?.emit('session:leave', { sessionId });
    try {
      if (sessionId) await api.patch(`/sessions/${sessionId}/end`);
    } catch (e) {
      console.warn('Failed to end session on server:', e);
    }
    try { router.replace('/(tabs)' as any); } catch {}
  }, [sessionId, socket, localStream, localScreenStream]);

  // What to focus upon?
  const hasRemoteScreen = !!remoteScreenStream;
  const focusScreen = hasRemoteScreen || isScreenSharing;

  return (
    <View style={styles.meetingContainer}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <View style={[styles.liveDot, { backgroundColor: remoteConnected ? '#22c55e' : COLORS.warning }]} />
          <Text style={[styles.liveText, { color: remoteConnected ? '#22c55e' : COLORS.warning }]}>
            {remoteConnected ? 'CONNECTED' : 'WAITING'}
          </Text>
          <Text style={styles.timerText}>{formatTime(elapsed)}</Text>
        </View>
        <View style={styles.topBarRight}>
          <View style={styles.participantBadge}>
            <Ionicons name="people" size={14} color={COLORS.textSecondary} />
            <Text style={styles.participantCount}>{remoteConnected ? '2' : '1'}</Text>
          </View>
        </View>
      </View>

      {/* Video Area */}
      <View style={[styles.videoArea, chatOpen && { marginRight: 340 }]}>
        {focusScreen ? (
          /* ── Screen Share Focus Layout ── */
          <View style={{ flex: 1, position: 'relative' }}>
            {/* Main: the screen being shared */}
            <View style={{ flex: 1, borderRadius: 12, overflow: 'hidden' }}>
              <WebVideo stream={hasRemoteScreen ? remoteScreenStream : localScreenStream} objectFit="contain" />
            </View>
            
            {/* PiP: Local camera */}
            <View style={{ position: 'absolute', bottom: 12, right: 12, width: 180, height: 135, borderRadius: 10, overflow: 'hidden', borderWidth: 2, borderColor: COLORS.primary + '50' }}>
              <WebVideo stream={localStream} isMirrored={true} isMuted={true} />
              {!isCamOn && <View style={styles.camOffOverlay}><Ionicons name="videocam-off" size={24} color={COLORS.error} /></View>}
            </View>
            
            {/* PiP: Remote camera */}
            {remoteConnected && (
              <View style={{ position: 'absolute', bottom: 12, right: 204, width: 180, height: 135, borderRadius: 10, overflow: 'hidden', borderWidth: 2, borderColor: '#22c55e50' }}>
                <WebVideo stream={remoteStream} isMirrored={false} isMuted={false} />
              </View>
            )}
          </View>
        ) : (
          /* ── Normal Grid Layout ── */
          <View style={styles.mockVideoGrid}>
            {/* Local video */}
            <View style={[styles.mockVideoSlot, { overflow: 'hidden', position: 'relative' }]}>
              <WebVideo stream={localStream} isMirrored={true} isMuted={true} />
              
              {!isCamOn && <View style={styles.camOffOverlay}><Ionicons name="videocam-off" size={32} color={COLORS.error} /></View>}
              <View style={{ position: 'absolute', bottom: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, zIndex: 10 }}>
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>You</Text>
              </View>
              {!isMicOn && (
                <View style={{ position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(239,68,68,0.8)', width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
                  <Ionicons name="mic-off" size={14} color="#fff" />
                </View>
              )}
            </View>

            {/* Remote video */}
            <View style={[styles.mockVideoSlot, { overflow: 'hidden', position: 'relative' }]}>
              {remoteConnected ? (
                <>
                  <WebVideo stream={remoteStream} isMirrored={false} isMuted={false} />
                  <View style={{ position: 'absolute', bottom: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, zIndex: 10 }}>
                    <Text style={{ color: '#22c55e', fontSize: 12, fontWeight: '600' }}>Participant</Text>
                  </View>
                </>
              ) : (
                <LinearGradient colors={['#1A1A2E', '#2A2A40']} style={styles.mockAvatar}>
                  <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: COLORS.secondary + '15', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                    <Ionicons name="person" size={36} color={COLORS.secondary} />
                  </View>
                  <Text style={styles.mockName}>Waiting for participant...</Text>
                  <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 6 }}>Share the session link to invite</Text>
                </LinearGradient>
              )}
            </View>
          </View>
        )}
      </View>

      {/* Controls */}
      <Animated.View style={[styles.controlBar, { opacity: controlsAnim }]}>
        <TouchableOpacity style={[styles.controlBtn, !isMicOn && styles.controlBtnOff]} onPress={() => setIsMicOn(!isMicOn)}>
          <Ionicons name={isMicOn ? 'mic' : 'mic-off'} size={22} color={isMicOn ? '#fff' : COLORS.error} />
          <Text style={styles.controlLabel}>{isMicOn ? 'Mute' : 'Unmute'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.controlBtn, !isCamOn && styles.controlBtnOff]} onPress={() => setIsCamOn(!isCamOn)}>
          <Ionicons name={isCamOn ? 'videocam' : 'videocam-off'} size={22} color={isCamOn ? '#fff' : COLORS.error} />
          <Text style={styles.controlLabel}>{isCamOn ? 'Camera' : 'Cam Off'}</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.controlBtn, isScreenSharing && styles.controlBtnActive, hasRemoteScreen && { opacity: 0.5 }]} 
          onPress={hasRemoteScreen ? undefined : toggleScreenShare}
          disabled={hasRemoteScreen}
        >
          <Ionicons name={isScreenSharing ? 'desktop' : 'desktop-outline'} size={22} color={isScreenSharing ? COLORS.primary : '#fff'} />
          <Text style={[styles.controlLabel, isScreenSharing && { color: COLORS.primary }]}>
            {hasRemoteScreen ? 'Viewing' : (isScreenSharing ? 'Stop Share' : 'Share')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.controlBtn, chatOpen && styles.controlBtnActive]} onPress={() => setChatOpen(!chatOpen)}>
          <Ionicons name="chatbubbles-outline" size={22} color={chatOpen ? COLORS.primary : '#fff'} />
          <Text style={[styles.controlLabel, chatOpen && { color: COLORS.primary }]}>Chat</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.endCallBtn} onPress={endCall}>
          <Ionicons name="call" size={22} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
          <Text style={styles.endCallLabel}>End</Text>
        </TouchableOpacity>
      </Animated.View>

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

// ──────────────────────────────────────────────
// Inner component – has access to LiveKit context
// ──────────────────────────────────────────────
function MeetingLayout({
  sessionId,
  chatOpen,
  setChatOpen,
  socket,
}: {
  sessionId?: string;
  chatOpen: boolean;
  setChatOpen: (v: boolean) => void;
  socket: Socket | null;
}) {
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();
  const [elapsed, setElapsed] = useState(0);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [participantCount, setParticipantCount] = useState(1);
  const controlsAnim = useRef(new Animated.Value(0)).current;

  // Track sources for grid
  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false }
  );

  // Session timer
  useEffect(() => {
    const interval = setInterval(() => setElapsed((p) => p + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  // Animate controls in
  useEffect(() => {
    Animated.timing(controlsAnim, {
      toValue: 1,
      duration: 500,
      delay: 300,
      useNativeDriver: true,
    }).start();
  }, []);

  // Track participant count
  useEffect(() => {
    if (!room) return;
    const update = () => setParticipantCount(room.numParticipants + 1);
    update();
    room.on(RoomEvent.ParticipantConnected, update);
    room.on(RoomEvent.ParticipantDisconnected, update);
    return () => {
      room.off(RoomEvent.ParticipantConnected, update);
      room.off(RoomEvent.ParticipantDisconnected, update);
    };
  }, [room]);

  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const toggleMic = async () => {
    await localParticipant.setMicrophoneEnabled(!isMicOn);
    setIsMicOn(!isMicOn);
  };

  const toggleCam = async () => {
    await localParticipant.setCameraEnabled(!isCamOn);
    setIsCamOn(!isCamOn);
  };

  const toggleScreenShare = async () => {
    try {
      await localParticipant.setScreenShareEnabled(!isScreenSharing);
      setIsScreenSharing(!isScreenSharing);
    } catch (e) {
      console.warn('Screen share failed:', e);
    }
  };

  const endCall = useCallback(async () => {
    try {
      if (sessionId) {
        await api.patch(`/sessions/${sessionId}/end`);
      }
    } catch (e) {
      console.warn('Failed to end session on server:', e);
    }
    room?.disconnect();
    router.replace('/(tabs)' as any);
  }, [room, sessionId]);

  return (
    <View style={styles.meetingContainer}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>LIVE</Text>
          <Text style={styles.timerText}>{formatTime(elapsed)}</Text>
        </View>
        <View style={styles.topBarRight}>
          <View style={styles.participantBadge}>
            <Ionicons name="people" size={14} color={COLORS.textSecondary} />
            <Text style={styles.participantCount}>{participantCount}</Text>
          </View>
        </View>
      </View>

      {/* Video Grid — use FocusLayout when screen sharing, GridLayout otherwise */}
      <View style={[styles.videoArea, chatOpen && { marginRight: 340 }]}>
        {tracks.some(t => t.source === Track.Source.ScreenShare) ? (
          <FocusLayout
            trackRef={tracks.find(t => t.source === Track.Source.ScreenShare)!}
            style={{ height: '100%' }}
          >
            <CarouselLayout
              tracks={tracks.filter(t => t.source === Track.Source.Camera)}
              style={{ height: 120, position: 'absolute', bottom: 8, right: 8 }}
            >
              <ParticipantTile />
            </CarouselLayout>
          </FocusLayout>
        ) : (
          <GridLayout tracks={tracks} style={{ height: '100%' }}>
            <ParticipantTile />
          </GridLayout>
        )}
      </View>

      {/* Control Bar */}
      <Animated.View style={[styles.controlBar, { opacity: controlsAnim, transform: [{ translateY: controlsAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }]}>
        {/* Mic */}
        <TouchableOpacity
          style={[styles.controlBtn, !isMicOn && styles.controlBtnOff]}
          onPress={toggleMic}
        >
          <Ionicons name={isMicOn ? 'mic' : 'mic-off'} size={22} color={isMicOn ? '#fff' : COLORS.error} />
          <Text style={styles.controlLabel}>{isMicOn ? 'Mute' : 'Unmute'}</Text>
        </TouchableOpacity>

        {/* Camera */}
        <TouchableOpacity
          style={[styles.controlBtn, !isCamOn && styles.controlBtnOff]}
          onPress={toggleCam}
        >
          <Ionicons name={isCamOn ? 'videocam' : 'videocam-off'} size={22} color={isCamOn ? '#fff' : COLORS.error} />
          <Text style={styles.controlLabel}>{isCamOn ? 'Camera' : 'Camera Off'}</Text>
        </TouchableOpacity>

        {/* Screen Share */}
        <TouchableOpacity
          style={[styles.controlBtn, isScreenSharing && styles.controlBtnActive]}
          onPress={toggleScreenShare}
        >
          <Ionicons name={isScreenSharing ? 'desktop' : 'desktop-outline'} size={22} color={isScreenSharing ? COLORS.primary : '#fff'} />
          <Text style={[styles.controlLabel, isScreenSharing && { color: COLORS.primary }]}>
            {isScreenSharing ? 'Stop Share' : 'Share Screen'}
          </Text>
        </TouchableOpacity>

        {/* Chat */}
        <TouchableOpacity
          style={[styles.controlBtn, chatOpen && styles.controlBtnActive]}
          onPress={() => setChatOpen(!chatOpen)}
        >
          <Ionicons name="chatbubbles-outline" size={22} color={chatOpen ? COLORS.primary : '#fff'} />
          <Text style={[styles.controlLabel, chatOpen && { color: COLORS.primary }]}>Chat</Text>
        </TouchableOpacity>

        {/* End Call */}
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
  outerContainer: { flex: 1, backgroundColor: '#000' },
  meetingContainer: { flex: 1, position: 'relative' },

  /* Loading / Error */
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bgDark,
  },
  pulseCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  loadingTitle: { color: COLORS.textPrimary, fontSize: FONTS.sizes.lg, fontWeight: '700' },
  loadingSubtext: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, marginTop: 6 },
  errorTitle: { color: COLORS.textPrimary, fontSize: FONTS.sizes.lg, fontWeight: '700', marginTop: SPACING.md },
  errorSubtext: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, marginTop: 6, textAlign: 'center', paddingHorizontal: 40 },
  leaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: SPACING.xl,
    backgroundColor: COLORS.error,
    paddingHorizontal: SPACING.xl,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  leaveBtnText: { color: '#fff', fontWeight: '700' },

  /* Top Bar */
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    backgroundColor: 'rgba(15, 15, 26, 0.8)',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
  },
  topBarLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  topBarRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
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
    fontVariant: ['tabular-nums'],
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
  },
  participantBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  participantCount: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, fontWeight: '600' },

  /* Video */
  videoArea: { flex: 1, paddingTop: 44 },

  /* Control Bar */
  controlBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: SPACING.md,
    backgroundColor: 'rgba(15, 15, 26, 0.9)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  controlBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 72,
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
    width: 72,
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
  /* Mock Styles */
  mockVideoGrid: {
    flex: 1,
    flexDirection: 'row',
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
});
