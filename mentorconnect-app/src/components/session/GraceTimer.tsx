import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

interface GraceTimerProps {
  /** Total grace period in seconds (default 300 = 5 min) */
  totalSeconds?: number;
  /** Called when timer expires */
  onExpired: () => void;
  /** Who we are waiting for */
  waitingFor: string;
  /** Whether the other person has joined */
  hasJoined: boolean;
}

export default function GraceTimer({
  totalSeconds = 300,
  onExpired,
  waitingFor,
  hasJoined,
}: GraceTimerProps) {
  const [remaining, setRemaining] = useState(totalSeconds);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (hasJoined) return; // Stop timer when joined

    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onExpired();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();

    return () => clearInterval(interval);
  }, [hasJoined]);

  if (hasJoined) return null;

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const progress = remaining / totalSeconds;
  const isUrgent = remaining < 60;

  return (
    <View style={[styles.container, isUrgent && styles.containerUrgent]}>
      <View style={styles.row}>
        <Animated.View style={[styles.iconCircle, isUrgent && styles.iconCircleUrgent, { transform: [{ scale: pulseAnim }] }]}>
          <Ionicons name="time" size={24} color={isUrgent ? COLORS.error : COLORS.warning} />
        </Animated.View>
        <View style={styles.info}>
          <Text style={[styles.title, isUrgent && { color: COLORS.error }]}>
            Waiting for {waitingFor}
          </Text>
          <Text style={styles.subtitle}>
            {isUrgent ? 'Session will auto-cancel soon' : 'Please wait — they may be connecting'}
          </Text>
        </View>
        <View style={styles.timerDisplay}>
          <Text style={[styles.timerText, isUrgent && { color: COLORS.error }]}>
            {mins}:{secs.toString().padStart(2, '0')}
          </Text>
        </View>
      </View>
      {/* Progress bar */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }, isUrgent && { backgroundColor: COLORS.error }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.warning + '10',
    borderWidth: 1,
    borderColor: COLORS.warning + '30',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  containerUrgent: {
    backgroundColor: COLORS.error + '10',
    borderColor: COLORS.error + '30',
  },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm },
  iconCircle: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: COLORS.warning + '20',
    alignItems: 'center', justifyContent: 'center',
  },
  iconCircleUrgent: { backgroundColor: COLORS.error + '20' },
  info: { flex: 1, marginLeft: SPACING.sm },
  title: { color: COLORS.warning, fontWeight: '700', fontSize: FONTS.sizes.md },
  subtitle: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, marginTop: 2 },
  timerDisplay: {
    backgroundColor: COLORS.bgCard,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  timerText: {
    color: COLORS.warning,
    fontSize: FONTS.sizes.xl,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 3,
    backgroundColor: COLORS.bgCardLight,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.warning,
    borderRadius: 2,
  },
});
