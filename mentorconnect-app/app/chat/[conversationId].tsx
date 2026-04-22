import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '../../src/components/ui';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';
import { useAuthStore } from '../../src/store/authStore';
import { getSocket } from '../../src/services/socketService';
import api from '../../src/services/api';

type Message = {
  id: string;
  content: string;
  senderId: string;
  createdAt: string;
};

export default function ChatScreen() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  const currentUser = useAuthStore((s) => s.user);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [otherUser, setOtherUser] = useState<any>(null);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/conversations/${conversationId}`);
        setMessages(res.data.messages || []);
        const other = res.data.participants?.find((p: any) => p.userId !== currentUser?.id);
        if (other) setOtherUser(other.user);
      } catch {}
    })();

    const socket = getSocket();
    if (socket) {
      const handler = (msg: any) => {
        if (msg.conversationId === conversationId) {
          setMessages(prev => [...prev, msg]);
        }
      };
      socket.on('dm:message', handler);
      return () => { socket.off('dm:message', handler); };
    }
  }, [conversationId]);

  const sendMessage = async () => {
    if (!text.trim() || !otherUser) return;
    const msgText = text.trim();
    setText('');
    try {
      await api.post('/conversations/message', {
        recipientId: otherUser.id,
        content: msgText,
      });
    } catch {}
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isMine = item.senderId === currentUser?.id;
    return (
      <View style={[styles.msgRow, isMine && styles.msgRowMine]}>
        {!isMine && <Avatar name={otherUser?.firstName || '?'} size={28} />}
        <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleOther]}>
          <Text style={[styles.msgText, isMine && { color: '#fff' }]}>{item.content}</Text>
          <Text style={[styles.msgTime, isMine && { color: 'rgba(255,255,255,0.6)' }]}>
            {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        {otherUser && (
          <>
            <Avatar name={`${otherUser.firstName} ${otherUser.lastName}`} size={36} />
            <Text style={styles.headerName}>{otherUser.firstName} {otherUser.lastName}</Text>
          </>
        )}
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={{ padding: SPACING.md, paddingBottom: 20 }}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="chatbubble-ellipses-outline" size={40} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>Start the conversation!</Text>
          </View>
        }
      />

      {/* Input */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder="Type a message..."
          placeholderTextColor={COLORS.textMuted}
          multiline
          maxLength={1000}
        />
        <TouchableOpacity style={[styles.sendBtn, !text.trim() && { opacity: 0.4 }]} onPress={sendMessage} disabled={!text.trim()}>
          <Ionicons name="send" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: SPACING.md, paddingTop: 50, paddingBottom: SPACING.sm,
    backgroundColor: COLORS.bgCard, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backBtn: { padding: 4 },
  headerName: { color: COLORS.textPrimary, fontSize: FONTS.sizes.md, fontWeight: '700' },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: SPACING.sm },
  msgRowMine: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '75%', paddingHorizontal: SPACING.md, paddingVertical: 10, borderRadius: RADIUS.lg },
  bubbleMine: { backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: COLORS.bgCard, borderBottomLeftRadius: 4 },
  msgText: { color: COLORS.textPrimary, fontSize: FONTS.sizes.md, lineHeight: 20 },
  msgTime: { color: COLORS.textMuted, fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyText: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, marginTop: SPACING.sm },
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 8,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    backgroundColor: COLORS.bgCard, borderTopWidth: 1, borderTopColor: COLORS.border,
    paddingBottom: Platform.OS === 'ios' ? 30 : SPACING.sm,
  },
  input: {
    flex: 1, backgroundColor: COLORS.bgInput, borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md, paddingVertical: 10,
    color: COLORS.textPrimary, fontSize: FONTS.sizes.md, maxHeight: 100,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
});
