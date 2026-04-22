import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, Image, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Card, Button } from '../../src/components/ui';
import { COLORS, FONTS, SPACING, RADIUS, CATEGORIES } from '../../src/constants';
import api from '../../src/services/api';

export default function InterviewsScreen() {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [loading, setLoading] = useState(false);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const headerAnim = useRef(new Animated.Value(0)).current;
  const bannerAnim = useRef(new Animated.Value(0)).current;
  const listAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.stagger(150, [
      Animated.timing(headerAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(bannerAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(listAnim, { toValue: 1, duration: 600, useNativeDriver: true })
    ]).start();
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await api.get('/interviews');
      setInterviews(res.data.data || []);
    } catch (e) {
      console.error('Failed to fetch interviews:', e);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchHistory();
    setRefreshing(false);
  };

  const difficulties = [
    { value: 'beginner', label: 'Beginner', icon: '🌱', color: COLORS.success },
    { value: 'intermediate', label: 'Intermediate', icon: '🔥', color: COLORS.warning },
    { value: 'advanced', label: 'Advanced', icon: '⚡', color: COLORS.error },
  ];

  const startInterview = async () => {
    if (!selectedCategory || !difficulty) return;
    setLoading(true);
    try {
      const res = await api.post('/interviews/start', { category: selectedCategory, difficulty });
      router.push(`/interview/${res.data.id}` as any);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to start interview');
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 8) return COLORS.success;
    if (score >= 5) return COLORS.warning;
    return COLORS.error;
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
    >
      <Animated.View style={{ opacity: headerAnim, transform: [{ translateY: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
          <Image source={require('../../assets/logo.png')} style={{ width: 40, height: 40, borderRadius: 12, marginRight: 12 }} />
          <Text style={styles.title}>AI Interviews</Text>
        </View>
        <Text style={styles.subtitle}>Practice with Gemini-powered logic & coding tests</Text>
      </Animated.View>

      <Animated.View style={{ opacity: bannerAnim, transform: [{ translateY: bannerAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }}>
        <LinearGradient colors={['#1A1A3E', '#2D2D5E']} style={styles.banner}>
          <Ionicons name="bulb" size={32} color={COLORS.star} />
          <View style={{ marginLeft: SPACING.md, flex: 1 }}>
            <Text style={styles.bannerTitle}>Improve Your Skills</Text>
            <Text style={styles.bannerText}>10 questions per session • Instant AI feedback • Track progress</Text>
          </View>
        </LinearGradient>
      </Animated.View>

      <Animated.View style={{ opacity: listAnim, transform: [{ translateY: listAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
        {/* Category Selection */}
        <Text style={styles.sectionTitle}>Choose Category</Text>
        <View style={styles.categoryGrid}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.catCard, selectedCategory === cat.name && styles.catCardActive]}
              onPress={() => setSelectedCategory(cat.name)}
            >
              <View style={[styles.catIcon, { backgroundColor: cat.color + '20' }]}>
                <Ionicons name={cat.icon as any} size={24} color={cat.color} />
              </View>
              <Text style={[styles.catName, selectedCategory === cat.name && { color: COLORS.primary }]}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Difficulty */}
        <Text style={styles.sectionTitle}>Select Difficulty</Text>
        <View style={styles.diffRow}>
          {difficulties.map((d) => (
            <TouchableOpacity
              key={d.value}
              style={[styles.diffCard, difficulty === d.value && { borderColor: d.color }]}
              onPress={() => setDifficulty(d.value)}
            >
              <Text style={styles.diffIcon}>{d.icon}</Text>
              <Text style={[styles.diffLabel, difficulty === d.value && { color: d.color }]}>{d.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Button
          title="Start Interview"
          onPress={startInterview}
          loading={loading}
          disabled={!selectedCategory || !difficulty}
          size="lg"
          style={{ marginTop: SPACING.xl }}
        />

        {/* Interview History */}
        {interviews.length > 0 && (
          <>
            <View style={styles.historyHeader}>
              <Text style={styles.sectionTitle}>Past Interviews</Text>
              <Text style={styles.historyCount}>{interviews.length} total</Text>
            </View>
            {interviews.map((iv) => (
              <TouchableOpacity
                key={iv.id}
                activeOpacity={0.8}
                onPress={() => {
                  if (iv.status === 'completed') {
                    router.push(`/interview/results/${iv.id}` as any);
                  } else {
                    router.push(`/interview/${iv.id}` as any);
                  }
                }}
              >
                <Card style={styles.historyCard}>
                  <View style={styles.historyRow}>
                    <View style={styles.historyInfo}>
                      <Text style={styles.historyCategory}>{iv.category}</Text>
                      <View style={styles.historyMeta}>
                        <Text style={styles.historyDiff}>{iv.difficulty}</Text>
                        <Text style={styles.historyDate}>{new Date(iv.createdAt).toLocaleDateString()}</Text>
                      </View>
                    </View>
                    {iv.status === 'completed' && iv.score !== null ? (
                      <View style={[styles.historyScore, { backgroundColor: getScoreColor(iv.score) + '20' }]}>
                        <Text style={[styles.historyScoreText, { color: getScoreColor(iv.score) }]}>
                          {iv.score.toFixed(1)}
                        </Text>
                      </View>
                    ) : (
                      <View style={[styles.historyScore, { backgroundColor: COLORS.warning + '20' }]}>
                        <Text style={[styles.historyScoreText, { color: COLORS.warning }]}>
                          In Progress
                        </Text>
                      </View>
                    )}
                    <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </>
        )}
      </Animated.View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingHorizontal: SPACING.md, paddingTop: 50 },
  title: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: FONTS.sizes.md, color: COLORS.textSecondary, marginBottom: SPACING.lg },
  banner: { borderRadius: RADIUS.lg, padding: SPACING.lg, flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.xl },
  bannerTitle: { color: COLORS.star, fontWeight: '700', fontSize: FONTS.sizes.md },
  bannerText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, marginTop: 2 },
  sectionTitle: { fontSize: FONTS.sizes.lg, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SPACING.md },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: SPACING.xl },
  catCard: {
    width: '47%', backgroundColor: COLORS.bgCard, borderRadius: RADIUS.md,
    padding: SPACING.md, alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.border,
  },
  catCardActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(108,99,255,0.1)' },
  catIcon: { width: 48, height: 48, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  catName: { color: COLORS.textSecondary, fontWeight: '600', fontSize: FONTS.sizes.sm },
  diffRow: { flexDirection: 'row', gap: 10 },
  diffCard: {
    flex: 1, backgroundColor: COLORS.bgCard, borderRadius: RADIUS.md,
    padding: SPACING.md, alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.border,
  },
  diffIcon: { fontSize: 28, marginBottom: 4 },
  diffLabel: { color: COLORS.textSecondary, fontWeight: '700', fontSize: FONTS.sizes.sm },

  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACING.xxl },
  historyCount: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm },
  historyCard: { marginBottom: SPACING.sm },
  historyRow: { flexDirection: 'row', alignItems: 'center' },
  historyInfo: { flex: 1 },
  historyCategory: { color: COLORS.textPrimary, fontWeight: '700', fontSize: FONTS.sizes.md },
  historyMeta: { flexDirection: 'row', gap: 8, marginTop: 2 },
  historyDiff: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, textTransform: 'capitalize' },
  historyDate: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs },
  historyScore: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: RADIUS.sm, marginRight: 8 },
  historyScoreText: { fontWeight: '800', fontSize: FONTS.sizes.sm },
});
