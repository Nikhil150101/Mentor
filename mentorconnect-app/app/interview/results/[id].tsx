import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator, Animated,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Card, Button } from '../../../src/components/ui';
import { COLORS, FONTS, SPACING, RADIUS } from '../../../src/constants';
import api from '../../../src/services/api';

export default function InterviewResultsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [interview, setInterview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const scoreAnim = useRef(new Animated.Value(0)).current;
  const listAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/interviews/${id}`);
        setInterview(res.data);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [id]);

  useEffect(() => {
    if (!interview) return;
    Animated.stagger(200, [
      Animated.spring(scoreAnim, { toValue: 1, useNativeDriver: true, tension: 40, friction: 7 }),
      Animated.timing(listAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
  }, [interview]);

  if (loading) {
    return (
      <View style={styles.loadingBox}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!interview) {
    return (
      <View style={styles.loadingBox}>
        <Ionicons name="alert-circle" size={48} color={COLORS.error} />
        <Text style={{ color: COLORS.textPrimary, marginTop: SPACING.md }}>Results not found</Text>
        <Button title="Go Back" onPress={() => router.back()} variant="ghost" style={{ marginTop: SPACING.lg }} />
      </View>
    );
  }

  const score = interview.score || 0;
  const answeredQs = interview.answers.filter((a: any) => a.score !== null);
  const avgScore = answeredQs.length > 0
    ? answeredQs.reduce((sum: number, a: any) => sum + (a.score || 0), 0) / answeredQs.length
    : 0;

  const getGrade = (s: number) => {
    if (s >= 9) return { label: 'Excellent', emoji: '🏆', color: COLORS.success };
    if (s >= 7) return { label: 'Good', emoji: '👏', color: COLORS.secondary };
    if (s >= 5) return { label: 'Average', emoji: '📚', color: COLORS.warning };
    return { label: 'Needs Work', emoji: '💪', color: COLORS.error };
  };

  const grade = getGrade(score);

  const getScoreColor = (s: number) => {
    if (s >= 8) return COLORS.success;
    if (s >= 5) return COLORS.warning;
    return COLORS.error;
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <Animated.View style={{ opacity: scoreAnim, transform: [{ scale: scoreAnim.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }}>
        <LinearGradient
          colors={[grade.color + '25', COLORS.bgCard]}
          style={styles.resultCard}
        >
          <Text style={styles.emoji}>{grade.emoji}</Text>
          <Text style={styles.gradeLabel}>{grade.label}</Text>

          <View style={styles.scoreCircle}>
            <Text style={[styles.scoreNumber, { color: grade.color }]}>{score.toFixed(1)}</Text>
            <Text style={styles.scoreOutOf}>/10</Text>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="layers" size={16} color={COLORS.textMuted} />
              <Text style={styles.metaText}>{interview.category}</Text>
            </View>
            <View style={styles.metaDot} />
            <View style={styles.metaItem}>
              <Ionicons name="speedometer" size={16} color={COLORS.textMuted} />
              <Text style={styles.metaText}>{interview.difficulty}</Text>
            </View>
            <View style={styles.metaDot} />
            <View style={styles.metaItem}>
              <Ionicons name="help-circle" size={16} color={COLORS.textMuted} />
              <Text style={styles.metaText}>{answeredQs.length}/{interview.totalQs}</Text>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Questions Breakdown */}
      <Animated.View style={{ opacity: listAnim, transform: [{ translateY: listAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }}>
        <Text style={styles.sectionTitle}>Question Breakdown</Text>
        {interview.answers.map((a: any, i: number) => (
          <Card key={a.id} style={styles.questionCard}>
            <View style={styles.qHeader}>
              <View style={styles.qBadge}>
                <Text style={styles.qBadgeText}>Q{a.order}</Text>
              </View>
              {a.score !== null && (
                <View style={[styles.qScore, { backgroundColor: getScoreColor(a.score) + '20' }]}>
                  <Text style={[styles.qScoreText, { color: getScoreColor(a.score) }]}>
                    {a.score.toFixed(1)}/10
                  </Text>
                </View>
              )}
            </View>
            <Text style={styles.qText}>{a.question}</Text>
            {a.userAnswer && (
              <>
                <Text style={styles.answerLabel}>Your Answer:</Text>
                <Text style={styles.answerText}>{a.userAnswer}</Text>
              </>
            )}
            {a.aiEvaluation && (
              <>
                <Text style={styles.evalLabel}>AI Feedback:</Text>
                <Text style={styles.evalText}>{a.aiEvaluation}</Text>
              </>
            )}
            {!a.userAnswer && (
              <Text style={styles.skippedText}>⏭ Skipped</Text>
            )}
          </Card>
        ))}
      </Animated.View>

      <Button
        title="Back to Interviews"
        onPress={() => router.replace('/(tabs)/interviews' as any)}
        size="lg"
        style={{ marginTop: SPACING.lg, marginBottom: SPACING.xxl }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingHorizontal: SPACING.md, paddingTop: 50 },
  loadingBox: { flex: 1, backgroundColor: COLORS.bgDark, alignItems: 'center', justifyContent: 'center' },

  resultCard: {
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emoji: { fontSize: 48, marginBottom: SPACING.sm },
  gradeLabel: { color: COLORS.textPrimary, fontSize: FONTS.sizes.xxl, fontWeight: '800' },
  scoreCircle: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: SPACING.md,
  },
  scoreNumber: { fontSize: 56, fontWeight: '800' },
  scoreOutOf: { color: COLORS.textMuted, fontSize: FONTS.sizes.xl, marginLeft: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: SPACING.lg },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, textTransform: 'capitalize' },
  metaDot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: COLORS.textMuted },

  sectionTitle: { color: COLORS.textPrimary, fontSize: FONTS.sizes.lg, fontWeight: '700', marginBottom: SPACING.md },

  questionCard: { padding: SPACING.md, marginBottom: SPACING.sm },
  qHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.sm },
  qBadge: { backgroundColor: COLORS.primary + '20', paddingHorizontal: 10, paddingVertical: 3, borderRadius: RADIUS.sm },
  qBadgeText: { color: COLORS.primary, fontWeight: '800', fontSize: FONTS.sizes.xs },
  qScore: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: RADIUS.sm },
  qScoreText: { fontWeight: '800', fontSize: FONTS.sizes.xs },
  qText: { color: COLORS.textPrimary, fontSize: FONTS.sizes.sm, lineHeight: 22, marginBottom: SPACING.sm },

  answerLabel: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, fontWeight: '700', textTransform: 'uppercase', marginTop: SPACING.sm },
  answerText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, lineHeight: 20, marginTop: 4 },
  evalLabel: { color: COLORS.info, fontSize: FONTS.sizes.xs, fontWeight: '700', textTransform: 'uppercase', marginTop: SPACING.md },
  evalText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, lineHeight: 20, marginTop: 4 },
  skippedText: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, fontStyle: 'italic', marginTop: SPACING.sm },
});
