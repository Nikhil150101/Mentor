import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, Card } from '../../src/components/ui';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';
import api from '../../src/services/api';

export default function BookingScreen() {
  const { slotId, duration, mentorId, price } = useLocalSearchParams<{
    slotId: string; duration: string; mentorId: string; price: string;
  }>();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState<'review' | 'paying'>('review');

  const handleConfirm = async () => {
    setLoading(true);
    setError('');
    try {
      // Step 1: Create booking (PAYMENT_PENDING)
      setStep('paying');
      const res = await api.post('/bookings', { slotId, duration: Number(duration) });
      const bookingId = res.data.id;

      // Step 2: Simulate payment confirmation
      await api.patch(`/bookings/${bookingId}/confirm-payment`);

      setSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Booking failed');
      setStep('review');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <View style={styles.container}>
        <View style={styles.successBox}>
          <LinearGradient colors={[COLORS.success + '30', COLORS.success + '10']} style={styles.successCircle}>
            <Ionicons name="checkmark-circle" size={72} color={COLORS.success} />
          </LinearGradient>
          <Text style={styles.successTitle}>Booking Confirmed! 🎉</Text>
          <Text style={styles.successText}>Your {duration}-minute session has been booked</Text>
          <Text style={styles.paymentText}>Payment processed successfully</Text>
          <Button title="View My Sessions" onPress={() => router.replace('/(tabs)/sessions')} size="lg" style={{ marginTop: SPACING.xl, width: '100%' }} />
          <Button title="Back to Home" onPress={() => router.replace('/(tabs)/home')} variant="ghost" style={{ marginTop: SPACING.sm }} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Confirm Booking</Text>

      <Card style={styles.summaryCard}>
        <View style={styles.row}>
          <Text style={styles.label}>Duration</Text>
          <Text style={styles.value}>{duration} minutes</Text>
        </View>
        <View style={[styles.row, { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: SPACING.sm }]}>
          <Text style={styles.label}>Session Fee</Text>
          <Text style={styles.value}>${(Number(price) / 100).toFixed(2)}</Text>
        </View>
        <View style={[styles.row, { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: SPACING.sm }]}>
          <Text style={[styles.label, { fontWeight: '700', color: COLORS.textPrimary }]}>Total</Text>
          <Text style={[styles.value, { color: COLORS.secondary, fontSize: FONTS.sizes.xl }]}>${(Number(price) / 100).toFixed(2)}</Text>
        </View>
      </Card>

      <Card style={styles.infoCard}>
        <Ionicons name="information-circle" size={20} color={COLORS.info} />
        <Text style={styles.infoText}>Payment will be processed via Stripe. You can cancel up to 1 hour before the session for a full refund.</Text>
      </Card>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button title="Confirm & Pay" onPress={handleConfirm} loading={loading} size="lg" style={{ marginTop: SPACING.lg }} />
      <Button title="Cancel" onPress={() => router.back()} variant="ghost" style={{ marginTop: SPACING.sm }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, padding: SPACING.lg, justifyContent: 'center' },
  title: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center', marginBottom: SPACING.xl },
  summaryCard: { marginBottom: SPACING.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: SPACING.sm },
  label: { color: COLORS.textSecondary, fontSize: FONTS.sizes.md },
  value: { color: COLORS.textPrimary, fontSize: FONTS.sizes.md, fontWeight: '700' },
  infoCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: SPACING.md },
  infoText: { flex: 1, color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, lineHeight: 20 },
  error: { color: COLORS.error, textAlign: 'center', marginTop: SPACING.md },
  successBox: { alignItems: 'center', padding: SPACING.xl },
  successCircle: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.lg },
  successTitle: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary },
  successText: { fontSize: FONTS.sizes.md, color: COLORS.textSecondary, marginTop: 4 },
  paymentText: { fontSize: FONTS.sizes.sm, color: COLORS.success, marginTop: 8, fontWeight: '600' },
});
