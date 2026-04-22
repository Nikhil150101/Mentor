import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Card } from '../../src/components/ui';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';
import api from '../../src/services/api';

type Transaction = {
  id: string;
  amount: number;
  platformFee: number;
  mentorPayout: number;
  status: string;
  createdAt: string;
  booking?: {
    user?: { firstName: string; lastName: string };
    duration?: number;
  };
};

export default function EarningsScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({ totalEarnings: 0, pendingPayout: 0, sessionsCompleted: 0, avgPerSession: 0 });
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const weeklyData = [35, 50, 42, 70, 55, 80, 65]; // Placeholder
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  useEffect(() => {
    fetchData();
    Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, []);

  const fetchData = async () => {
    try {
      const [bookingsRes, statsRes] = await Promise.all([
        api.get('/bookings?limit=50'),
        api.get('/mentors/me/stats').catch(() => null),
      ]);

      const allBookings = bookingsRes.data.data || [];
      const completed = allBookings.filter((b: any) => b.status === 'COMPLETED');

      // Build transaction-like data from bookings
      const txns: Transaction[] = allBookings
        .filter((b: any) => ['COMPLETED', 'CONFIRMED'].includes(b.status))
        .map((b: any) => ({
          id: b.id,
          amount: b.amount || 0,
          platformFee: b.platformFee || 0,
          mentorPayout: (b.amount || 0) - (b.platformFee || 0),
          status: b.status === 'COMPLETED' ? 'paid' : 'pending',
          createdAt: b.createdAt,
          booking: { user: b.user, duration: b.duration },
        }));

      setTransactions(txns);

      const totalEarnings = txns.reduce((sum, t) => sum + t.mentorPayout, 0);
      const pendingPayout = txns.filter(t => t.status === 'pending').reduce((sum, t) => sum + t.mentorPayout, 0);

      setStats({
        totalEarnings,
        pendingPayout,
        sessionsCompleted: completed.length,
        avgPerSession: completed.length > 0 ? Math.round(totalEarnings / completed.length) : 0,
      });

      if (statsRes?.data) {
        setStats(prev => ({
          ...prev,
          totalEarnings: statsRes.data.earnings || prev.totalEarnings,
        }));
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const maxWeekly = Math.max(...weeklyData, 1);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
    >
      <Animated.View style={{ opacity: fadeAnim }}>
        <Text style={styles.title}>Earnings</Text>
        <Text style={styles.subtitle}>Your revenue and payouts</Text>

        {/* Hero Earnings Card */}
        <Card style={styles.heroCard}>
          <LinearGradient
            colors={[COLORS.primary + '20', COLORS.primary + '05']}
            style={styles.heroGradient}
          >
            <Text style={styles.heroLabel}>Total Earnings</Text>
            <Text style={styles.heroAmount}>${(stats.totalEarnings / 100).toFixed(2)}</Text>
            <View style={styles.heroSubRow}>
              <View style={styles.heroSub}>
                <View style={[styles.heroDot, { backgroundColor: COLORS.warning }]} />
                <Text style={styles.heroSubText}>Pending: ${(stats.pendingPayout / 100).toFixed(2)}</Text>
              </View>
              <View style={styles.heroSub}>
                <View style={[styles.heroDot, { backgroundColor: COLORS.success }]} />
                <Text style={styles.heroSubText}>{stats.sessionsCompleted} sessions</Text>
              </View>
            </View>
          </LinearGradient>
        </Card>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <Card style={styles.statBox}>
            <Ionicons name="trending-up" size={22} color={COLORS.success} />
            <Text style={styles.statVal}>${(stats.avgPerSession / 100).toFixed(0)}</Text>
            <Text style={styles.statLabel}>Avg / Session</Text>
          </Card>
          <Card style={styles.statBox}>
            <Ionicons name="checkmark-done" size={22} color={COLORS.info} />
            <Text style={styles.statVal}>{stats.sessionsCompleted}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </Card>
          <Card style={styles.statBox}>
            <Ionicons name="hourglass" size={22} color={COLORS.warning} />
            <Text style={styles.statVal}>${(stats.pendingPayout / 100).toFixed(0)}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </Card>
        </View>

        {/* Weekly Chart */}
        <Text style={[styles.sectionTitle, { marginTop: SPACING.lg }]}>This Week</Text>
        <Card style={styles.chartCard}>
          <View style={styles.chartContainer}>
            {weeklyData.map((val, i) => {
              const barH = (val / maxWeekly) * 80;
              const isMax = val === Math.max(...weeklyData);
              return (
                <View key={i} style={styles.barCol}>
                  <Text style={[styles.barVal, isMax && { color: COLORS.primary }]}>${val}</Text>
                  <View style={styles.barTrack}>
                    <LinearGradient
                      colors={isMax ? [COLORS.primary, COLORS.primary + '60'] : [COLORS.primary + '40', COLORS.primary + '10']}
                      style={[styles.bar, { height: barH }]}
                    />
                  </View>
                  <Text style={[styles.barDay, isMax && { color: COLORS.primary }]}>{days[i]}</Text>
                </View>
              );
            })}
          </View>
        </Card>

        {/* Transaction History */}
        <Text style={[styles.sectionTitle, { marginTop: SPACING.lg }]}>Transaction History</Text>
        {transactions.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="receipt-outline" size={40} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No transactions yet</Text>
          </Card>
        ) : (
          transactions.map((txn) => (
            <Card key={txn.id} style={styles.txnCard}>
              <View style={styles.txnRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txnName}>
                    {txn.booking?.user?.firstName} {txn.booking?.user?.lastName}
                  </Text>
                  <Text style={styles.txnDate}>{new Date(txn.createdAt).toLocaleDateString()}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.txnAmount}>+${(txn.mentorPayout / 100).toFixed(2)}</Text>
                  <View style={[styles.txnBadge, { backgroundColor: txn.status === 'paid' ? COLORS.success + '15' : COLORS.warning + '15' }]}>
                    <Text style={[styles.txnBadgeText, { color: txn.status === 'paid' ? COLORS.success : COLORS.warning }]}>
                      {txn.status}
                    </Text>
                  </View>
                </View>
              </View>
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
  heroCard: { marginBottom: SPACING.md, padding: 0, overflow: 'hidden' },
  heroGradient: { padding: SPACING.lg },
  heroLabel: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, fontWeight: '600' },
  heroAmount: { color: COLORS.textPrimary, fontSize: 40, fontWeight: '900', marginTop: 4 },
  heroSubRow: { flexDirection: 'row', gap: 20, marginTop: SPACING.sm },
  heroSub: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroDot: { width: 8, height: 8, borderRadius: 4 },
  heroSubText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, fontWeight: '600' },
  statsGrid: { flexDirection: 'row', gap: 10 },
  statBox: { flex: 1, alignItems: 'center', paddingVertical: 18 },
  statVal: { color: COLORS.textPrimary, fontSize: FONTS.sizes.xl, fontWeight: '800', marginTop: 8 },
  statLabel: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, fontWeight: '600', marginTop: 2 },
  sectionTitle: { fontSize: FONTS.sizes.lg, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SPACING.sm },
  chartCard: { padding: SPACING.md },
  chartContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 120 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barTrack: { width: 22, height: 80, backgroundColor: COLORS.bgInput, borderRadius: 11, overflow: 'hidden', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 11 },
  barVal: { color: COLORS.textMuted, fontSize: 9, fontWeight: '600' },
  barDay: { color: COLORS.textMuted, fontSize: 10, fontWeight: '600' },
  txnCard: { marginBottom: 8 },
  txnRow: { flexDirection: 'row', alignItems: 'center' },
  txnName: { color: COLORS.textPrimary, fontWeight: '700', fontSize: FONTS.sizes.md },
  txnDate: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, marginTop: 2 },
  txnAmount: { color: COLORS.success, fontWeight: '800', fontSize: FONTS.sizes.lg },
  txnBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: RADIUS.full, marginTop: 2 },
  txnBadgeText: { fontSize: 10, fontWeight: '700' },
  emptyCard: { alignItems: 'center', padding: SPACING.xl },
  emptyText: { color: COLORS.textMuted, fontSize: FONTS.sizes.md, marginTop: SPACING.sm },
});
