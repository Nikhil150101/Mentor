import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Platform,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar, Card, Button } from '../../../src/components/ui';
import { COLORS, FONTS, SPACING, RADIUS } from '../../../src/constants';
import api from '../../../src/services/api';

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetchBooking();
  }, [id]);

  const fetchBooking = async () => {
    try {
      const res = await api.get(`/bookings/${id}`);
      setBooking(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    const doCancel = async () => {
      setCancelling(true);
      try {
        await api.patch(`/bookings/${id}/cancel`);
        fetchBooking();
      } catch (e: any) {
        alert(e.response?.data?.message || 'Failed to cancel');
      } finally {
        setCancelling(false);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to cancel this booking?')) doCancel();
    } else {
      Alert.alert('Cancel Booking', 'Are you sure?', [
        { text: 'No', style: 'cancel' },
        { text: 'Yes, Cancel', style: 'destructive', onPress: doCancel },
      ]);
    }
  };

  const statusConfig: Record<string, { color: string; icon: string; label: string }> = {
    PAYMENT_PENDING: { color: COLORS.warning, icon: 'time', label: 'Payment Pending' },
    CONFIRMED: { color: COLORS.success, icon: 'checkmark-circle', label: 'Confirmed' },
    IN_PROGRESS: { color: COLORS.primary, icon: 'videocam', label: 'In Progress' },
    COMPLETED: { color: COLORS.info, icon: 'checkmark-done', label: 'Completed' },
    CANCELLED: { color: COLORS.error, icon: 'close-circle', label: 'Cancelled' },
    DISPUTED: { color: COLORS.error, icon: 'alert-circle', label: 'Disputed' },
  };

  if (loading) {
    return (
      <View style={styles.loadingBox}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!booking) {
    return (
      <View style={styles.loadingBox}>
        <Text style={{ color: COLORS.textPrimary }}>Booking not found</Text>
        <Button title="Go Back" onPress={() => router.back()} variant="ghost" style={{ marginTop: SPACING.lg }} />
      </View>
    );
  }

  const status = statusConfig[booking.status] || statusConfig.PAYMENT_PENDING;
  const mentor = booking.mentor;
  const mentorUser = mentor?.user;
  const canCancel = ['PAYMENT_PENDING', 'CONFIRMED'].includes(booking.status);
  const canJoin = ['CONFIRMED', 'IN_PROGRESS'].includes(booking.status) && booking.session;
  const canReview = booking.status === 'COMPLETED' && !booking.review;

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
      </TouchableOpacity>

      {/* Status Banner */}
      <LinearGradient colors={[status.color + '20', COLORS.bgCard]} style={styles.statusBanner}>
        <Ionicons name={status.icon as any} size={28} color={status.color} />
        <Text style={[styles.statusLabel, { color: status.color }]}>{status.label}</Text>
      </LinearGradient>

      {/* Mentor Info */}
      {mentorUser && (
        <Card style={styles.mentorCard}>
          <View style={styles.mentorRow}>
            <Avatar name={`${mentorUser.firstName} ${mentorUser.lastName}`} uri={mentorUser.avatarUrl} size={56} />
            <View style={styles.mentorInfo}>
              <Text style={styles.mentorName}>{mentorUser.firstName} {mentorUser.lastName}</Text>
              <Text style={styles.mentorEmail}>{mentorUser.email}</Text>
            </View>
          </View>
        </Card>
      )}

      {/* Details */}
      <Card style={styles.detailCard}>
        <DetailRow icon="calendar" label="Scheduled" value={new Date(booking.scheduledAt).toLocaleString()} />
        <DetailRow icon="time" label="Duration" value={`${booking.duration} minutes`} />
        <DetailRow icon="cash" label="Amount" value={`$${(booking.amount / 100).toFixed(2)}`} />
        <DetailRow icon="business" label="Platform Fee" value={`$${(booking.platformFee / 100).toFixed(2)}`} last />
      </Card>

      {/* Session info */}
      {booking.session && (
        <Card style={styles.detailCard}>
          <DetailRow icon="videocam" label="Room" value={booking.session.livekitRoom} />
          <DetailRow icon="pulse" label="Status" value={booking.session.status} />
          {booking.session.durationSecs && (
            <DetailRow icon="stopwatch" label="Actual Duration" value={`${Math.round(booking.session.durationSecs / 60)} min`} />
          )}
        </Card>
      )}

      {/* Review */}
      {booking.review && (
        <Card style={styles.detailCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
            <Ionicons name="star" size={18} color={COLORS.star} />
            <Text style={{ color: COLORS.textPrimary, fontWeight: '700', marginLeft: 6, fontSize: FONTS.sizes.md }}>
              Your Review - {booking.review.rating}/5
            </Text>
          </View>
          {booking.review.comment && (
            <Text style={{ color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, lineHeight: 20 }}>
              {booking.review.comment}
            </Text>
          )}
        </Card>
      )}

      {/* Actions */}
      <View style={styles.actions}>
        {canJoin && (
          <Button
            title="Join Session"
            onPress={() => router.push(`/session/${booking.session.id}`)}
            size="lg"
            style={{ marginBottom: SPACING.sm }}
          />
        )}
        {canReview && (
          <Button
            title="Leave Review ⭐"
            onPress={() => router.push(`/review/${booking.id}` as any)}
            size="lg"
            variant="outline"
            style={{ marginBottom: SPACING.sm }}
          />
        )}
        {canCancel && (
          <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel} disabled={cancelling}>
            <Ionicons name="close-circle" size={18} color={COLORS.error} />
            <Text style={styles.cancelText}>{cancelling ? 'Cancelling...' : 'Cancel Booking'}</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

function DetailRow({ icon, label, value, last }: { icon: string; label: string; value: string; last?: boolean }) {
  return (
    <View style={[drStyles.row, !last && drStyles.rowBorder]}>
      <View style={drStyles.left}>
        <Ionicons name={icon as any} size={16} color={COLORS.textMuted} />
        <Text style={drStyles.label}>{label}</Text>
      </View>
      <Text style={drStyles.value}>{value}</Text>
    </View>
  );
}

const drStyles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  left: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm },
  value: { color: COLORS.textPrimary, fontSize: FONTS.sizes.sm, fontWeight: '600' },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingHorizontal: SPACING.md, paddingTop: 50 },
  loadingBox: { flex: 1, backgroundColor: COLORS.bgDark, alignItems: 'center', justifyContent: 'center' },
  backBtn: { marginBottom: SPACING.md, padding: 4 },

  statusBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.md,
    borderWidth: 1, borderColor: COLORS.border,
  },
  statusLabel: { fontSize: FONTS.sizes.lg, fontWeight: '800' },

  mentorCard: { marginBottom: SPACING.md },
  mentorRow: { flexDirection: 'row', alignItems: 'center' },
  mentorInfo: { flex: 1, marginLeft: SPACING.md },
  mentorName: { color: COLORS.textPrimary, fontSize: FONTS.sizes.md, fontWeight: '700' },
  mentorEmail: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, marginTop: 2 },

  detailCard: { marginBottom: SPACING.md },

  actions: { marginTop: SPACING.md },
  cancelBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: RADIUS.md,
    backgroundColor: COLORS.error + '15',
  },
  cancelText: { color: COLORS.error, fontWeight: '700', fontSize: FONTS.sizes.md },
});
