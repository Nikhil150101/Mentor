import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, ActivityIndicator, Animated,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Card, Button } from '../../src/components/ui';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';
import api from '../../src/services/api';

interface Answer {
  id: string;
  question: string;
  questionType: string;
  userAnswer: string | null;
  aiEvaluation: string | null;
  score: number | null;
  order: number;
}

interface InterviewData {
  id: string;
  category: string;
  difficulty: string;
  totalQs: number;
  status: string;
  answers: Answer[];
}

export default function InterviewSessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [interview, setInterview] = useState<InterviewData | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [lastEval, setLastEval] = useState<{ score: number; feedback: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const feedbackAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchInterview();
  }, [id]);

  const fetchInterview = async () => {
    try {
      const res = await api.get(`/interviews/${id}`);
      setInterview(res.data);
      // Find first unanswered question
      const firstUnanswered = res.data.answers.findIndex((a: Answer) => !a.userAnswer);
      setCurrentQ(firstUnanswered >= 0 ? firstUnanswered : 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(30);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();
  }, [currentQ]);

  const animateFeedbackIn = () => {
    feedbackAnim.setValue(0);
    Animated.spring(feedbackAnim, { toValue: 1, useNativeDriver: true, tension: 50, friction: 7 }).start();
  };

  const submitAnswer = async () => {
    if (!interview || answer.length < 10) return;
    setSubmitting(true);
    try {
      const res = await api.post(`/interviews/${id}/answer`, {
        order: interview.answers[currentQ].order,
        answer,
      });
      setLastEval({
        score: res.data.score || 0,
        feedback: res.data.aiEvaluation || 'No feedback available',
      });
      setShowFeedback(true);
      animateFeedbackIn();
      // Update local state
      const updated = { ...interview };
      updated.answers[currentQ] = { ...updated.answers[currentQ], ...res.data };
      setInterview(updated);
    } catch (e: any) {
      alert(e.response?.data?.message || 'Failed to submit answer');
    } finally {
      setSubmitting(false);
    }
  };

  const nextQuestion = () => {
    setShowFeedback(false);
    setLastEval(null);
    setAnswer('');
    if (currentQ < (interview?.answers.length || 0) - 1) {
      setCurrentQ(currentQ + 1);
    }
  };

  const completeInterview = async () => {
    try {
      await api.post(`/interviews/${id}/complete`);
      router.replace(`/interview/results/${id}` as any);
    } catch (e: any) {
      alert(e.response?.data?.message || 'Failed to complete interview');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingBox}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading interview...</Text>
      </View>
    );
  }

  if (!interview) {
    return (
      <View style={styles.loadingBox}>
        <Ionicons name="alert-circle" size={48} color={COLORS.error} />
        <Text style={styles.errorText}>Interview not found</Text>
        <Button title="Go Back" onPress={() => router.back()} variant="ghost" style={{ marginTop: SPACING.lg }} />
      </View>
    );
  }

  const currentAnswer = interview.answers[currentQ];
  const isLastQuestion = currentQ === interview.answers.length - 1;
  const answeredCount = interview.answers.filter((a) => a.userAnswer).length;
  const progress = answeredCount / interview.totalQs;

  const getScoreColor = (score: number) => {
    if (score >= 8) return COLORS.success;
    if (score >= 5) return COLORS.warning;
    return COLORS.error;
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerCategory}>{interview.category}</Text>
          <Text style={styles.headerDifficulty}>{interview.difficulty}</Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <LinearGradient
            colors={[COLORS.primary, COLORS.secondary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.progressFill, { width: `${progress * 100}%` }]}
          />
        </View>
        <Text style={styles.progressText}>
          {answeredCount}/{interview.totalQs} answered
        </Text>
      </View>

      {/* Question Card */}
      <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
        <Card style={styles.questionCard}>
          <View style={styles.questionHeader}>
            <View style={styles.qBadge}>
              <Text style={styles.qBadgeText}>Q{currentQ + 1}</Text>
            </View>
            <View style={[styles.typeBadge, { backgroundColor: currentAnswer.questionType === 'coding' ? COLORS.warning + '20' : COLORS.info + '20' }]}>
              <Ionicons
                name={currentAnswer.questionType === 'coding' ? 'code-slash' : 'bulb'}
                size={14}
                color={currentAnswer.questionType === 'coding' ? COLORS.warning : COLORS.info}
              />
              <Text style={[styles.typeText, { color: currentAnswer.questionType === 'coding' ? COLORS.warning : COLORS.info }]}>
                {currentAnswer.questionType === 'coding' ? 'Coding' : 'Conceptual'}
              </Text>
            </View>
          </View>
          <Text style={styles.questionText}>{currentAnswer.question}</Text>
        </Card>

        {/* Already answered? Show evaluation */}
        {currentAnswer.userAnswer && !showFeedback && (
          <Card style={styles.answeredCard}>
            <Text style={styles.answeredLabel}>Your Answer:</Text>
            <Text style={styles.answeredText}>{currentAnswer.userAnswer}</Text>
            {currentAnswer.score !== null && (
              <View style={styles.scoreRow}>
                <View style={[styles.scoreBadge, { backgroundColor: getScoreColor(currentAnswer.score) + '20' }]}>
                  <Text style={[styles.scoreText, { color: getScoreColor(currentAnswer.score) }]}>
                    {currentAnswer.score.toFixed(1)}/10
                  </Text>
                </View>
              </View>
            )}
            {currentAnswer.aiEvaluation && (
              <>
                <Text style={styles.feedbackLabel}>AI Feedback:</Text>
                <Text style={styles.feedbackText}>{currentAnswer.aiEvaluation}</Text>
              </>
            )}
          </Card>
        )}

        {/* Feedback after submission */}
        {showFeedback && lastEval && (
          <Animated.View style={{ opacity: feedbackAnim, transform: [{ scale: feedbackAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }}>
            <Card style={styles.feedbackCard}>
              <View style={styles.feedbackHeader}>
                <Ionicons name="checkmark-circle" size={28} color={COLORS.success} />
                <Text style={styles.feedbackTitle}>Answer Submitted!</Text>
              </View>
              <View style={styles.scoreRow}>
                <View style={[styles.scoreBadgeLg, { backgroundColor: getScoreColor(lastEval.score) + '20', borderColor: getScoreColor(lastEval.score) + '40' }]}>
                  <Text style={[styles.scoreLg, { color: getScoreColor(lastEval.score) }]}>
                    {lastEval.score.toFixed(1)}
                  </Text>
                  <Text style={styles.scoreMax}>/10</Text>
                </View>
              </View>
              <Text style={styles.feedbackLabel}>AI Evaluation:</Text>
              <Text style={styles.feedbackText}>{lastEval.feedback}</Text>

              {isLastQuestion ? (
                <Button title="Complete Interview 🎉" onPress={completeInterview} size="lg" style={{ marginTop: SPACING.lg }} />
              ) : (
                <Button title="Next Question →" onPress={nextQuestion} size="lg" style={{ marginTop: SPACING.lg }} />
              )}
            </Card>
          </Animated.View>
        )}

        {/* Answer Input */}
        {!currentAnswer.userAnswer && !showFeedback && (
          <View style={styles.answerSection}>
            <Text style={styles.answerLabel}>Your Answer</Text>
            <TextInput
              style={styles.answerInput}
              value={answer}
              onChangeText={setAnswer}
              placeholder="Type your answer here (min 10 characters)..."
              placeholderTextColor={COLORS.textMuted}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />
            <Text style={[styles.charCount, answer.length >= 10 && { color: COLORS.success }]}>
              {answer.length} characters {answer.length < 10 ? `(${10 - answer.length} more needed)` : '✓'}
            </Text>
            <Button
              title={submitting ? 'Evaluating with AI...' : 'Submit Answer'}
              onPress={submitAnswer}
              loading={submitting}
              disabled={answer.length < 10}
              size="lg"
              style={{ marginTop: SPACING.md }}
            />
          </View>
        )}

        {/* Navigation dots */}
        <View style={styles.dotsRow}>
          {interview.answers.map((a, i) => (
            <TouchableOpacity
              key={i}
              style={[
                styles.dot,
                i === currentQ && styles.dotActive,
                a.userAnswer && styles.dotAnswered,
              ]}
              onPress={() => {
                if (!showFeedback) {
                  setCurrentQ(i);
                  setAnswer('');
                }
              }}
            />
          ))}
        </View>
      </Animated.View>

      <View style={{ height: 60 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingHorizontal: SPACING.md, paddingTop: 50 },
  loadingBox: { flex: 1, backgroundColor: COLORS.bgDark, alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: COLORS.textMuted, marginTop: SPACING.md },
  errorText: { color: COLORS.textPrimary, fontSize: FONTS.sizes.lg, marginTop: SPACING.md },

  header: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md },
  backBtn: { padding: 8 },
  headerInfo: { flex: 1, marginLeft: SPACING.sm },
  headerCategory: { color: COLORS.textPrimary, fontSize: FONTS.sizes.lg, fontWeight: '700' },
  headerDifficulty: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, textTransform: 'capitalize' },

  progressContainer: { marginBottom: SPACING.lg },
  progressBar: { height: 6, backgroundColor: COLORS.bgCardLight, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  progressText: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, marginTop: 6, textAlign: 'right' },

  questionCard: { padding: SPACING.lg, marginBottom: SPACING.md },
  questionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md },
  qBadge: { backgroundColor: COLORS.primary + '20', paddingHorizontal: 12, paddingVertical: 4, borderRadius: RADIUS.sm },
  qBadgeText: { color: COLORS.primary, fontWeight: '800', fontSize: FONTS.sizes.sm },
  typeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.sm },
  typeText: { fontWeight: '600', fontSize: FONTS.sizes.xs },
  questionText: { color: COLORS.textPrimary, fontSize: FONTS.sizes.md, lineHeight: 24, fontWeight: '500' },

  answeredCard: { padding: SPACING.md, marginBottom: SPACING.md, borderColor: COLORS.primary + '30', borderWidth: 1 },
  answeredLabel: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, fontWeight: '700', textTransform: 'uppercase', marginBottom: 6 },
  answeredText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, lineHeight: 20 },
  scoreRow: { flexDirection: 'row', marginTop: SPACING.sm },
  scoreBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: RADIUS.sm },
  scoreText: { fontWeight: '800', fontSize: FONTS.sizes.sm },

  feedbackCard: { padding: SPACING.lg, marginBottom: SPACING.md, borderColor: COLORS.success + '30', borderWidth: 1 },
  feedbackHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md },
  feedbackTitle: { color: COLORS.success, fontSize: FONTS.sizes.lg, fontWeight: '700' },
  scoreBadgeLg: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: RADIUS.md, borderWidth: 1, flexDirection: 'row', alignItems: 'baseline' },
  scoreLg: { fontWeight: '800', fontSize: FONTS.sizes.xxl },
  scoreMax: { color: COLORS.textMuted, fontSize: FONTS.sizes.md, marginLeft: 2 },
  feedbackLabel: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, fontWeight: '700', textTransform: 'uppercase', marginTop: SPACING.md, marginBottom: 6 },
  feedbackText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, lineHeight: 22 },

  answerSection: { marginTop: SPACING.sm },
  answerLabel: { color: COLORS.textPrimary, fontSize: FONTS.sizes.md, fontWeight: '700', marginBottom: SPACING.sm },
  answerInput: {
    backgroundColor: COLORS.bgInput, borderRadius: RADIUS.md, padding: SPACING.md,
    color: COLORS.textPrimary, fontSize: FONTS.sizes.sm, minHeight: 140,
    borderWidth: 1, borderColor: COLORS.border, lineHeight: 22,
  },
  charCount: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, textAlign: 'right', marginTop: 6 },

  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: SPACING.xl },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.bgCardLight },
  dotActive: { backgroundColor: COLORS.primary, width: 24 },
  dotAnswered: { backgroundColor: COLORS.success },
});
