import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TextInput, FlatList, TouchableOpacity,
  KeyboardAvoidingView, Platform, Animated, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { getSocket } from '../../services/socketService';

interface Message {
  id: string;
  senderId: string;
  content: string;
  createdAt: string;
}

interface PreSessionChatProps {
  mentorId: string;
  mentorName: string;
  onClose: () => void;
}

export default function PreSessionChat({ mentorId, mentorName, onClose }: PreSessionChatProps) {
  const user = useAuthStore((s) => s.user);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    loadConversation();
    
    // Listen for new messages via socket
    const socket = getSocket();
    if (socket) {
      const handler = (msg: Message) => {
        setMessages((prev) => [...prev, msg]);
      };
      socket.on('dm:message', handler);
      return () => { socket.off('dm:message', handler); };
    }
  }, []);

  const loadConversation = async () => {
    try {
      const res = await api.get(`/conversations/with/${mentorId}`);
      if (res.data) {
        setConversationId(res.data.id);
        setMessages(res.data.messages || []);
      }
    } catch (e: any) {
      // 404 = no conversation yet, that's ok
      if (e.response?.status !== 404) console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setSending(true);
    try {
      const res = await api.post('/conversations/message', {
        recipientId: mentorId,
        content: trimmed,
        conversationId,
      });
      if (res.data.conversationId) setConversationId(res.data.conversationId);
      // Optimistic add
      setMessages((prev) => [...prev, {
        id: res.data.id || Date.now().toString(),
        senderId: user?.id || '',
        content: trimmed,
        createdAt: new Date().toISOString(),
      }]);
      setText('');
    } catch (e: any) {
      alert(e.response?.data?.message || 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>{mentorName}</Text>
          <Text style={styles.headerStatus}>Pre-session chat</Text>
        </View>
      </View>

      {/* Info Banner */}
      <View style={styles.infoBanner}>
        <Ionicons name="information-circle" size={16} color={COLORS.info} />
        <Text style={styles.infoText}>
          Ask questions before booking. This helps you decide if this mentor is the right fit.
        </Text>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          style={styles.messageList}
          contentContainerStyle={styles.messageContent}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => {
            const isMe = item.senderId === user?.id;
            return (
              <View style={[styles.msgRow, isMe && styles.msgRowMe]}>
                <View style={[styles.msgBubble, isMe ? styles.msgBubbleMe : styles.msgBubbleOther]}>
                  <Text style={[styles.msgText, isMe && styles.msgTextMe]}>{item.content}</Text>
                  <Text style={[styles.msgTime, isMe && styles.msgTimeMe]}>{formatTime(item.createdAt)}</Text>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="chatbubble-ellipses-outline" size={40} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>Start a conversation with {mentorName}</Text>
              <Text style={styles.emptySubtext}>Ask about their expertise, availability, or approach</Text>
            </View>
          }
        />
      )}

      {/* Input */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Type your question..."
            placeholderTextColor={COLORS.textMuted}
            onSubmitEditing={sendMessage}
            returnKeyType="send"
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!text.trim() || sending) && styles.sendBtnDisabled]}
            onPress={sendMessage}
            disabled={!text.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="send" size={18} color={text.trim() ? '#fff' : COLORS.textMuted} />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.md, paddingVertical: 14, paddingTop: 50,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
  },
  closeBtn: { padding: 8 },
  headerInfo: { marginLeft: SPACING.sm },
  headerName: { color: COLORS.textPrimary, fontSize: FONTS.sizes.md, fontWeight: '700' },
  headerStatus: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs },
  infoBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: SPACING.md, paddingVertical: 10,
    backgroundColor: COLORS.info + '10',
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  infoText: { color: COLORS.info, fontSize: FONTS.sizes.xs, flex: 1 },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  messageList: { flex: 1 },
  messageContent: { padding: SPACING.md, paddingBottom: SPACING.lg },
  msgRow: { marginBottom: 8, alignItems: 'flex-start' },
  msgRowMe: { alignItems: 'flex-end' },
  msgBubble: { maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: RADIUS.md },
  msgBubbleMe: { backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
  msgBubbleOther: { backgroundColor: COLORS.bgCardLight, borderBottomLeftRadius: 4 },
  msgText: { color: COLORS.textPrimary, fontSize: FONTS.sizes.sm, lineHeight: 20 },
  msgTextMe: { color: '#fff' },
  msgTime: { color: COLORS.textMuted, fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },
  msgTimeMe: { color: 'rgba(255,255,255,0.6)' },
  emptyBox: { alignItems: 'center', paddingTop: 80 },
  emptyText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.md, marginTop: SPACING.md, textAlign: 'center' },
  emptySubtext: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, marginTop: 4 },
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    padding: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.border, gap: 8,
  },
  input: {
    flex: 1, backgroundColor: COLORS.bgInput, borderRadius: RADIUS.md,
    paddingHorizontal: 14, paddingVertical: 10, color: COLORS.textPrimary,
    fontSize: FONTS.sizes.sm, borderWidth: 1, borderColor: COLORS.border,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: COLORS.bgCardLight },
});
