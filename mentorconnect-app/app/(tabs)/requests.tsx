import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Animated, Alert, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card, Button, Avatar } from '../../src/components/ui';
import { useAuthStore } from '../../src/store/authStore';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';
import api from '../../src/services/api';

type Booking = {
  id: string;
  status: string;
  scheduledAt: string;
  duration: number;
  amount: number;
  createdAt: string;
  user: { id: string; firstName: string; lastName: string; avatarUrl?: string; email?: string };
};

export default function MentorRequestsScreen() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'>('ALL');
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchBookings();
    Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, []);

  const fetchBookings = async () => {
    try {
      const res = await api.get('/bookings?limit=50');
      setBookings(res.data.data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBookings();
    setRefreshing(false);
  };

  const handleAction = async (bookingId: string, action: 'confirm' | 'cancel') => {
    const doAction = async () => {
      try {
        if (action === 'confirm') {
          await api.patch(`/bookings/${bookingId}/confirm-payment`);
        } else {
          await api.patch(`/bookings/${bookingId}/cancel`);
        }
        await fetchBookings();
      } catch (e: any) {
        const msg = e.response?.data?.message || 'Action failed';
        Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Error', msg);
      }
    };

    if (action === 'cancel') {
      if (Platform.OS === 'web') {
        if (window.confirm('Decline this request?')) doAction();
      } else {
        Alert.alert('Decline', 'Are you sure?', [
          { text: 'No', style: 'cancel' },
          { text: 'Yes, Decline', style: 'destructive', onPress: doAction },
        ]);
      }
    } else {
      doAction();
    }
  };

  const filtered = filter === 'ALL' ? bookings : bookings.filter(b => b.status === filter);
  const filters: typeof filter[] = ['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

  const statusColor = (s: string) => {
    switch (s) {
      case 'CONFIRMED': return COLORS.success;
      case 'PAYMENT_PENDING': case 'PENDING': return COLORS.warning;
      case 'COMPLETED': return COLORS.info;
      case 'CANCELLED': return COLORS.error;
      default: return COLORS.textMuted;
    }
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
    >
      <Animated.View style={{ opacity: fadeAnim }}>
        <Text style={styles.title}>Booking Requests</Text>
        <Text style={styles.subtitle}>Manage incoming session requests</Text>

        {/* Filter chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.lg }}>
          {filters.map((f) => (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.filterChip, filter === f && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                {f === 'ALL' ? `All (${bookings.length})` : `${f} (${bookings.filter(b => b.status === f).length})`}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Stats row */}
        <View style={styles.statsRow}>
          <Card style={styles.miniStat}>
            <Text style={styles.miniStatVal}>{bookings.filter(b => b.status === 'PAYMENT_PENDING').length}</Text>
            <Text style={styles.miniStatLabel}>Pending</Text>
          </Card>
          <Card style={styles.miniStat}>
            <Text style={[styles.miniStatVal, { color: COLORS.success }]}>{bookings.filter(b => b.status === 'CONFIRMED').length}</Text>
            <Text style={styles.miniStatLabel}>Confirmed</Text>
          </Card>
          <Card style={styles.miniStat}>
            <Text style={[styles.miniStatVal, { color: COLORS.info }]}>{bookings.filter(b => b.status === 'COMPLETED').length}</Text>
            <Text style={styles.miniStatLabel}>Completed</Text>
          </Card>
        </View>

        {/* Booking Cards */}
        {loading ? (
          <Card style={{ alignItems: 'center', padding: SPACING.xl }}>
            <Text style={{ color: COLORS.textMuted }}>Loading requests...</Text>
          </Card>
        ) : filtered.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="document-text-outline" size={44} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No requests</Text>
            <Text style={styles.emptyText}>
              {filter === 'ALL' ? 'No booking requests yet' : `No ${filter.toLowerCase()} requests`}
            </Text>
          </Card>
        ) : (
          filtered.map((booking) => (
            <Card key={booking.id} style={styles.bookingCard}>
              <View style={styles.bookingHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Avatar name={`${booking.user?.firstName} ${booking.user?.lastName}`} size={40} uri={booking.user?.avatarUrl} />
                  <View>
                    <Text style={styles.userName}>{booking.user?.firstName} {booking.user?.lastName}</Text>
                    <Text style={styles.userEmail}>{booking.user?.email}</Text>
                  </View>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: statusColor(booking.status) + '15' }]}>
                  <View style={[styles.statusDot, { backgroundColor: statusColor(booking.status) }]} />
                  <Text style={[styles.statusText, { color: statusColor(booking.status) }]}>{booking.status}</Text>
                </View>
              </View>

              <View style={styles.bookingDetails}>
                <View style={styles.detailRow}>
                  <Ionicons name="calendar-outline" size={16} color={COLORS.textMuted} />
                  <Text style={styles.detailText}>{new Date(booking.scheduledAt).toLocaleDateString()} at {new Date(booking.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="time-outline" size={16} color={COLORS.textMuted} />
                  <Text style={styles.detailText}>{booking.duration} minutes</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="cash-outline" size={16} color={COLORS.textMuted} />
                  <Text style={[styles.detailText, { color: COLORS.success, fontWeight: '700' }]}>${(booking.amount / 100).toFixed(2)}</Text>
                </View>
              </View>

              {/* Actions */}
              {booking.status === 'PAYMENT_PENDING' && (
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.acceptBtn}
                    onPress={() => handleAction(booking.id, 'confirm')}
                  >
                    <Ionicons name="checkmark" size={18} color="#fff" />
                    <Text style={styles.acceptBtnText}>Accept</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.declineBtn}
                    onPress={() => handleAction(booking.id, 'cancel')}
                  >
                    <Ionicons name="close" size={18} color={COLORS.error} />
                    <Text style={styles.declineBtnText}>Decline</Text>
                  </TouchableOpacity>
                </View>
              )}

              {booking.status === 'CONFIRMED' && (
                <TouchableOpacity
                  style={styles.joinBtn}
                  onPress={() => router.push(`/session/${booking.id}`)}
                >
                  <Ionicons name="videocam" size={18} color="#fff" />
                  <Text style={styles.joinBtnText}>Join Session</Text>
                </TouchableOpacity>
              )}
            </Card>
          ))
        )}
      </Animated.View>
      <View style={{ height: 80 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingHorizontal: SPACING.md, paddingTop: 50 },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.textPrimary },
  subtitle: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, marginTop: 2, marginBottom: SPACING.lg },
  filterChip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bgCard, marginRight: 8, borderWidth: 1, borderColor: COLORS.border,
  },
  filterChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterText: { color: COLORS.textMuted, fontWeight: '600', fontSize: FONTS.sizes.xs },
  filterTextActive: { color: '#fff' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: SPACING.lg },
  miniStat: { flex: 1, alignItems: 'center', paddingVertical: 16 },
  miniStatVal: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.warning },
  miniStatLabel: { fontSize: FONTS.sizes.xs, color: COLORS.textMuted, fontWeight: '600', marginTop: 2 },
  bookingCard: { marginBottom: SPACING.md, padding: SPACING.md },
  bookingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm },
  userName: { color: COLORS.textPrimary, fontWeight: '700', fontSize: FONTS.sizes.md },
  userEmail: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: FONTS.sizes.xs, fontWeight: '700' },
  bookingDetails: { gap: 8, marginBottom: SPACING.md, paddingTop: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.border },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm },
  actionRow: { flexDirection: 'row', gap: 10 },
  acceptBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: COLORS.success, paddingVertical: 12, borderRadius: RADIUS.md },
  acceptBtnText: { color: '#fff', fontWeight: '700', fontSize: FONTS.sizes.sm },
  declineBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: COLORS.error + '15', paddingVertical: 12, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.error + '30' },
  declineBtnText: { color: COLORS.error, fontWeight: '700', fontSize: FONTS.sizes.sm },
  joinBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: COLORS.primary, paddingVertical: 12, borderRadius: RADIUS.md },
  joinBtnText: { color: '#fff', fontWeight: '700' },
  emptyCard: { alignItems: 'center', padding: SPACING.xl },
  emptyTitle: { color: COLORS.textPrimary, fontWeight: '700', fontSize: FONTS.sizes.lg, marginTop: SPACING.sm },
  emptyText: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, marginTop: 4 },
});
