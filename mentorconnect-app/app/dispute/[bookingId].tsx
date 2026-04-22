import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Animated,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Button } from '../../src/components/ui';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';
import api from '../../src/services/api';

const REASONS = [
  'Mentor was a no-show',
  'Poor quality session',
  'Inappropriate behavior',
  'Technical issues',
  'Overcharged',
  'Other',
];

export default function DisputeScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const successAnim = useState(new Animated.Value(0))[0];

  const handleSubmit = async () => {
    if (!reason) return;
    setLoading(true);
    try {
      await api.post('/disputes', { bookingId, reason, description: description.trim() || undefined });
      setSuccess(true);
      Animated.spring(successAnim, { toValue: 1, useNativeDriver: true, tension: 40, friction: 7 }).start();
    } catch (e: any) {
      alert(e.response?.data?.message || 'Failed to submit dispute');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <View style={styles.successContainer}>
        <Animated.View style={{ opacity: successAnim, transform: [{ scale: successAnim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
          <LinearGradient colors={[COLORS.warning + '20', COLORS.bgCard]} style={styles.successCircle}>
            <Ionicons name="shield-checkmark" size={72} color={COLORS.warning} />
          </LinearGradient>
          <Text style={styles.successTitle}>Dispute Filed</Text>
          <Text style={styles.successText}>Our team will review and respond within 24 hours</Text>
          <Button title="Back to Sessions" onPress={() => router.replace('/(tabs)/sessions')} size="lg" style={{ marginTop: SPACING.xl, width: '100%' }} />
        </Animated.View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
      </TouchableOpacity>

      <Ionicons name="alert-circle" size={40} color={COLORS.warning} style={{ alignSelf: 'center', marginBottom: SPACING.sm }} />
      <Text style={styles.title}>Report an Issue</Text>
      <Text style={styles.subtitle}>We take disputes seriously and will investigate promptly</Text>

      {/* Reason Selection */}
      <Text style={styles.sectionTitle}>What went wrong?</Text>
      {REASONS.map((r) => (
        <TouchableOpacity
          key={r}
          style={[styles.reasonChip, reason === r && styles.reasonChipActive]}
          onPress={() => setReason(r)}
        >
          <Ionicons name={reason === r ? 'radio-button-on' : 'radio-button-off'} size={20} color={reason === r ? COLORS.warning : COLORS.textMuted} />
          <Text style={[styles.reasonText, reason === r && styles.reasonTextActive]}>{r}</Text>
        </TouchableOpacity>
      ))}

      {/* Description */}
      <Text style={styles.sectionTitle}>Additional Details (optional)</Text>
      <TextInput
        style={styles.input}
        value={description}
        onChangeText={setDescription}
        placeholder="Describe what happened..."
        placeholderTextColor={COLORS.textMuted}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
      />

      {/* Warning */}
      <View style={styles.warningBox}>
        <Ionicons name="information-circle" size={16} color={COLORS.info} />
        <Text style={styles.warningText}>
          Filing a dispute will flag this booking for admin review. Abuse of disputes may result in account restrictions.
        </Text>
      </View>

      <Button title="Submit Dispute" onPress={handleSubmit} loading={loading} disabled={!reason} size="lg"
        style={{ marginTop: SPACING.lg, marginBottom: SPACING.xxl, backgroundColor: COLORS.warning }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingHorizontal: SPACING.md, paddingTop: 50 },
  successContainer: { flex: 1, backgroundColor: COLORS.bgDark, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },
  successCircle: { width: 130, height: 130, borderRadius: 65, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: SPACING.lg },
  successTitle: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center' },
  successText: { fontSize: FONTS.sizes.md, color: COLORS.textSecondary, marginTop: 4, textAlign: 'center' },
  backBtn: { marginBottom: SPACING.md, padding: 4 },
  title: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center' },
  subtitle: { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4, marginBottom: SPACING.xl },
  sectionTitle: { color: COLORS.textPrimary, fontSize: FONTS.sizes.lg, fontWeight: '700', marginBottom: SPACING.sm, marginTop: SPACING.md },
  reasonChip: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: SPACING.md, paddingVertical: 14, borderRadius: RADIUS.md,
    backgroundColor: COLORS.bgCard, borderWidth: 1, borderColor: COLORS.border, marginBottom: 8,
  },
  reasonChipActive: { borderColor: COLORS.warning, backgroundColor: COLORS.warning + '10' },
  reasonText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.md },
  reasonTextActive: { color: COLORS.warning, fontWeight: '600' },
  input: {
    backgroundColor: COLORS.bgInput, borderRadius: RADIUS.md, padding: SPACING.md,
    color: COLORS.textPrimary, fontSize: FONTS.sizes.sm, minHeight: 100,
    borderWidth: 1, borderColor: COLORS.border, lineHeight: 22,
  },
  warningBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    padding: SPACING.md, marginTop: SPACING.md, borderRadius: RADIUS.md,
    backgroundColor: COLORS.info + '10', borderWidth: 1, borderColor: COLORS.info + '20',
  },
  warningText: { color: COLORS.info, fontSize: FONTS.sizes.xs, flex: 1, lineHeight: 18 },
});
