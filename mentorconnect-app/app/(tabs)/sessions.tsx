import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Card, Avatar } from '../../src/components/ui';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';
import api from '../../src/services/api';
import { useAuthStore } from '../../src/store/authStore';

export default function SessionsScreen() {
  const currentUser = useAuthStore((s) => s.user);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [bookings, setBookings] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchBookings = async () => {
    try {
      const res = await api.get('/bookings');
      setBookings(res.data.data || []);
    } catch {}
  };

  useEffect(() => { fetchBookings(); }, []);

  const upcoming = bookings.filter((b) => ['CONFIRMED', 'PAYMENT_PENDING', 'IN_PROGRESS'].includes(b.status));
  const past = bookings.filter((b) => ['COMPLETED', 'CANCELLED', 'DISPUTED'].includes(b.status));
  const data = tab === 'upcoming' ? upcoming : past;

  const statusColor = (status: string) => {
    const map: Record<string, string> = {
      CONFIRMED: COLORS.success, PAYMENT_PENDING: COLORS.warning,
      COMPLETED: COLORS.info, CANCELLED: COLORS.error, IN_PROGRESS: COLORS.primary,
      DISPUTED: COLORS.warning,
    };
    return map[status] || COLORS.textMuted;
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Sessions</Text>

      <View style={styles.tabRow}>
        {(['upcoming', 'past'] as const).map((t) => (
          <TouchableOpacity key={t} style={[styles.tab, tab === t && styles.tabActive]} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'upcoming' ? `Upcoming (${upcoming.length})` : `Past (${past.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await fetchBookings(); setRefreshing(false); }} tintColor={COLORS.primary} />}
        renderItem={({ item }) => {
          const otherPerson = currentUser?.role === 'MENTOR' ? item.user : item.mentor?.user;
          const isJoinable = ['CONFIRMED', 'IN_PROGRESS'].includes(item.status) && item.session;
          return (
          <TouchableOpacity activeOpacity={0.8} onPress={() => router.push(`/booking/detail/${item.id}` as any)}>
          <Card style={styles.card}>
            <View style={styles.row}>
              <Avatar
                name={`${otherPerson?.firstName || ''} ${otherPerson?.lastName || ''}`}
                uri={otherPerson?.avatarUrl}
                size={48}
              />
              <View style={styles.info}>
                <Text style={styles.name}>{otherPerson?.firstName} {otherPerson?.lastName}</Text>
                <Text style={styles.time}>
                  <Ionicons name="time" size={12} color={COLORS.textMuted} /> {item.duration} min • {new Date(item.scheduledAt).toLocaleDateString()}
                </Text>
              </View>
              <View style={[styles.badge, { backgroundColor: statusColor(item.status) + '20' }]}>
                <Text style={[styles.badgeText, { color: statusColor(item.status) }]}>
                  {item.status.replace('_', ' ')}
                </Text>
              </View>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Amount:</Text>
              <Text style={styles.priceValue}>${(item.amount / 100).toFixed(2)}</Text>
            </View>
            {isJoinable && (
              <TouchableOpacity
                style={styles.joinBtn}
                onPress={(e) => { e.stopPropagation(); router.push(`/session/${item.session.id}`); }}
              >
                <Ionicons name="videocam" size={16} color="#fff" />
                <Text style={styles.joinBtnText}>Join Session</Text>
              </TouchableOpacity>
            )}
            {item.status === 'COMPLETED' && !item.review && (
              <TouchableOpacity
                style={styles.reviewBtn}
                onPress={(e) => { e.stopPropagation(); router.push(`/review/${item.id}` as any); }}
              >
                <Ionicons name="star-outline" size={16} color={COLORS.star} />
                <Text style={styles.reviewBtnText}>Leave Review</Text>
              </TouchableOpacity>
            )}
            {item.status === 'COMPLETED' && !item.dispute && (
              <TouchableOpacity
                style={styles.disputeBtn}
                onPress={(e) => { e.stopPropagation(); router.push(`/dispute/${item.id}` as any); }}
              >
                <Ionicons name="alert-circle-outline" size={16} color={COLORS.error} />
                <Text style={styles.disputeBtnText}>Report Issue</Text>
              </TouchableOpacity>
            )}
          </Card>
          </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="calendar-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No {tab} sessions</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingHorizontal: SPACING.md, paddingTop: 50 },
  title: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary, marginBottom: SPACING.md },
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: SPACING.md },
  tab: { flex: 1, paddingVertical: 10, borderRadius: RADIUS.md, backgroundColor: COLORS.bgCard, alignItems: 'center' },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { color: COLORS.textMuted, fontWeight: '600', fontSize: FONTS.sizes.sm },
  tabTextActive: { color: '#fff' },
  card: { marginBottom: SPACING.sm },
  row: { flexDirection: 'row', alignItems: 'center' },
  info: { flex: 1, marginLeft: SPACING.md },
  name: { color: COLORS.textPrimary, fontWeight: '700', fontSize: FONTS.sizes.md },
  time: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.sm },
  badgeText: { fontSize: FONTS.sizes.xs, fontWeight: '700', textTransform: 'capitalize' },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: SPACING.sm, paddingTop: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.border },
  priceLabel: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm },
  priceValue: { color: COLORS.secondary, fontWeight: '700', fontSize: FONTS.sizes.md },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: COLORS.textMuted, fontSize: FONTS.sizes.md, marginTop: SPACING.md },
  joinBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: COLORS.primary, paddingVertical: 10, borderRadius: RADIUS.sm,
    marginTop: SPACING.sm,
  },
  joinBtnText: { color: '#fff', fontWeight: '700', fontSize: FONTS.sizes.sm },
  reviewBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: COLORS.star + '15', paddingVertical: 10, borderRadius: RADIUS.sm,
    marginTop: SPACING.sm,
  },
  reviewBtnText: { color: COLORS.star, fontWeight: '700', fontSize: FONTS.sizes.sm },
  disputeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: COLORS.error + '10', paddingVertical: 10, borderRadius: RADIUS.sm,
    marginTop: 6, borderWidth: 1, borderColor: COLORS.error + '20',
  },
  disputeBtnText: { color: COLORS.error, fontWeight: '600', fontSize: FONTS.sizes.xs },
});
