import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Card } from '../../src/components/ui';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';
import { useAuthStore } from '../../src/store/authStore';
import { getSocket } from '../../src/services/socketService';
import api from '../../src/services/api';

type Conversation = {
  id: string;
  participants: { userId: string; user: { firstName: string; lastName: string; avatarUrl?: string } }[];
  messages: { content: string; createdAt: string; senderId: string }[];
  updatedAt: string;
};

export default function MessagesScreen() {
  const currentUser = useAuthStore((s) => s.user);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchConversations = useCallback(async () => {
    try {
      const res = await api.get('/conversations');
      setConversations(res.data || []);
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchConversations();
    const socket = getSocket();
    if (socket) {
      const handler = () => fetchConversations();
      socket.on('dm:message', handler);
      return () => { socket.off('dm:message', handler); };
    }
  }, []);

  const getOtherUser = (conv: Conversation) => {
    const other = conv.participants.find(p => p.userId !== currentUser?.id);
    return other?.user || { firstName: 'Unknown', lastName: '', avatarUrl: undefined };
  };

  const renderItem = ({ item }: { item: Conversation }) => {
    const other = getOtherUser(item);
    const lastMsg = item.messages[0];
    const isMyMsg = lastMsg?.senderId === currentUser?.id;
    const timeStr = lastMsg ? new Date(lastMsg.createdAt).toLocaleDateString() : '';

    return (
      <TouchableOpacity activeOpacity={0.8} onPress={() => router.push({ pathname: '/chat/[conversationId]' as any, params: { conversationId: item.id } })}>
        <Card style={styles.convCard}>
          <View style={styles.convRow}>
            <Avatar name={`${other.firstName} ${other.lastName}`} uri={other.avatarUrl} size={50} showOnline />
            <View style={styles.convInfo}>
              <View style={styles.convHeader}>
                <Text style={styles.convName}>{other.firstName} {other.lastName}</Text>
                <Text style={styles.convTime}>{timeStr}</Text>
              </View>
              <Text style={styles.convPreview} numberOfLines={1}>
                {isMyMsg ? 'You: ' : ''}{lastMsg?.content || 'No messages yet'}
              </Text>
            </View>
          </View>
        </Card>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Messages</Text>
      <Text style={styles.subtitle}>Pre-session conversations with mentors</Text>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await fetchConversations(); setRefreshing(false); }} tintColor={COLORS.primary} />}
        contentContainerStyle={{ paddingBottom: 80 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="chatbubbles-outline" size={56} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>{loading ? 'Loading...' : 'No conversations yet'}</Text>
            <Text style={styles.emptyText}>Message a mentor from their profile to start chatting</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingHorizontal: SPACING.md, paddingTop: 50 },
  title: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: FONTS.sizes.sm, color: COLORS.textMuted, marginBottom: SPACING.md, marginTop: 2 },
  convCard: { marginBottom: SPACING.xs },
  convRow: { flexDirection: 'row', alignItems: 'center' },
  convInfo: { flex: 1, marginLeft: SPACING.md },
  convHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  convName: { color: COLORS.textPrimary, fontSize: FONTS.sizes.md, fontWeight: '700' },
  convTime: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs },
  convPreview: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, marginTop: 2 },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { color: COLORS.textSecondary, fontSize: FONTS.sizes.lg, fontWeight: '600', marginTop: SPACING.md },
  emptyText: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, marginTop: 4, textAlign: 'center', maxWidth: 260 },
});
