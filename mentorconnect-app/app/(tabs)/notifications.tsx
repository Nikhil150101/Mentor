import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';
import api from '../../src/services/api';
import { useNotificationStore } from '../../src/store/notificationStore';
import { getSocket } from '../../src/services/socketService';

export default function NotificationsScreen() {
  const { notifications, setNotifications, resetUnread, addNotification } = useNotificationStore();
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      const data = res.data.data || [];
      setNotifications(data);
    } catch {}
  }, []);

  useEffect(() => {
    fetchNotifications();
    resetUnread();

    // Listen for real-time notifications
    const socket = getSocket();
    if (socket) {
      const handler = (notification: any) => {
        addNotification(notification);
      };
      socket.on('notification:new', handler);
      return () => { socket.off('notification:new', handler); };
    }
  }, []);

  // Reset unread on every focus
  useEffect(() => {
    resetUnread();
  }, [notifications]);

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
    } catch {}
  };

  const typeIcon = (type: string) => {
    const map: Record<string, { name: string; color: string }> = {
      booking_confirmed: { name: 'checkmark-circle', color: COLORS.success },
      session_starting: { name: 'videocam', color: COLORS.primary },
      payout_sent: { name: 'card', color: COLORS.secondary },
      mentor_approved: { name: 'star', color: COLORS.star },
      booking_cancelled: { name: 'close-circle', color: COLORS.error },
      mentor_online: { name: 'person', color: COLORS.success },
      session_reminder: { name: 'alarm', color: COLORS.warning },
      favorite_available: { name: 'heart', color: COLORS.error },
    };
    return map[type] || { name: 'notifications', color: COLORS.textMuted };
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchNotifications();
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Notifications</Text>
        <TouchableOpacity onPress={markAllRead}>
          <Text style={styles.markAll}>Mark all read</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        renderItem={({ item }) => {
          const icon = typeIcon(item.type);
          return (
            <View style={[styles.item, !item.isRead && styles.unread]}>
              <View style={[styles.iconCircle, { backgroundColor: icon.color + '20' }]}>
                <Ionicons name={icon.name as any} size={20} color={icon.color} />
              </View>
              <View style={styles.content}>
                <Text style={styles.itemTitle}>{item.title}</Text>
                <Text style={styles.itemBody}>{item.body}</Text>
                <Text style={styles.itemTime}>{formatTimeAgo(item.createdAt)}</Text>
              </View>
              {!item.isRead && <View style={styles.dot} />}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="notifications-off-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No notifications yet</Text>
            <Text style={styles.emptySubtext}>You'll see alerts here when something happens</Text>
          </View>
        }
      />
    </View>
  );
}

function formatTimeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString();
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingTop: 50 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.md, marginBottom: SPACING.md },
  title: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary },
  markAll: { color: COLORS.primary, fontSize: FONTS.sizes.sm, fontWeight: '600' },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.md, paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  unread: { backgroundColor: 'rgba(108,99,255,0.05)' },
  iconCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1, marginLeft: SPACING.md },
  itemTitle: { color: COLORS.textPrimary, fontWeight: '700', fontSize: FONTS.sizes.md },
  itemBody: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, marginTop: 2, lineHeight: 20 },
  itemTime: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, marginTop: 4 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyText: { color: COLORS.textMuted, fontSize: FONTS.sizes.md, marginTop: SPACING.md },
  emptySubtext: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, marginTop: 4 },
});
