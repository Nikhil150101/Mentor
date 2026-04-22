import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, TouchableOpacity, RefreshControl, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Card } from '../../src/components/ui';
import { useAuthStore } from '../../src/store/authStore';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';
import api from '../../src/services/api';

const { width: SCREEN_W } = Dimensions.get('window');

export default function DashboardScreen() {
  const user = useAuthStore((s) => s.user);
  const [refreshing, setRefreshing] = useState(false);
  const [upcomingSessions, setUpcomingSessions] = useState<any[]>([]);
  const [mentorStats, setMentorStats] = useState({
    sessionsToday: 0, earnings: 0, avgRating: 0, hoursTaught: 0,
    totalSessions: 0, completionRate: 92,
  });
  const [weeklyEarnings, setWeeklyEarnings] = useState<number[]>([30, 55, 45, 80, 65, 90, 70]);

  const headerAnim = useRef(new Animated.Value(0)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;
  const chartAnim = useRef(new Animated.Value(0)).current;
  const listAnim = useRef(new Animated.Value(0)).current;

  const stats = [
    { icon: 'videocam', label: 'Sessions Today', value: mentorStats.sessionsToday.toString(), color: COLORS.primary },
    { icon: 'cash', label: 'Total Earnings', value: `$${(mentorStats.earnings / 100).toFixed(0)}`, color: COLORS.success },
    { icon: 'star', label: 'Rating', value: mentorStats.avgRating.toFixed(1), color: COLORS.star },
    { icon: 'time', label: 'Hours Taught', value: mentorStats.hoursTaught.toString(), color: COLORS.info },
  ];

  const quickActions = [
    { icon: 'calendar', label: 'Availability', color: COLORS.primary, route: '/mentor/availability' },
    { icon: 'analytics', label: 'Reviews', color: COLORS.star, route: '/(tabs)/sessions' },
    { icon: 'toggle', label: 'Go Online', color: COLORS.success, action: 'toggleOnline' },
    { icon: 'settings-sharp', label: 'Settings', color: COLORS.info, route: '/settings' },
  ];

  const fetchDashboardData = async () => {
    try {
      const [bookingsRes, statsRes] = await Promise.all([
        api.get('/bookings'),
        api.get('/mentors/me/stats')
      ]);
      const allBookings = bookingsRes.data.data || [];
      const upcoming = allBookings.filter((b: any) => ['CONFIRMED', 'PAYMENT_PENDING'].includes(b.status));
      setUpcomingSessions(upcoming);
      if (statsRes.data) {
        setMentorStats(prev => ({ ...prev, ...statsRes.data }));
      }
    } catch (e) { console.error('Dashboard fetch error:', e); }
  };

  useEffect(() => {
    fetchDashboardData();
    Animated.stagger(120, [
      Animated.timing(headerAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(statsAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(chartAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(listAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  const toggleOnline = async () => {
    try {
      await api.patch('/mentors/online-status');
    } catch {}
  };

  const maxEarning = Math.max(...weeklyEarnings, 1);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
    >
      {/* Header */}
      <Animated.View style={{ opacity: headerAnim, transform: [{ translateY: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
        <Text style={styles.title}>Dashboard</Text>
        <Text style={{ color: COLORS.textMuted, fontSize: FONTS.sizes.md, marginBottom: SPACING.md }}>
          Welcome back, <Text style={{ color: COLORS.textPrimary, fontWeight: '700' }}>{user?.firstName}</Text> 👋
        </Text>
      </Animated.View>

      {/* Quick Actions */}
      <Animated.View style={[styles.quickRow, { opacity: headerAnim }]}>
        {quickActions.map((a, i) => (
          <TouchableOpacity
            key={i}
            style={styles.quickBtn}
            activeOpacity={0.7}
            onPress={() => {
              if (a.action === 'toggleOnline') toggleOnline();
              else if (a.route) router.push(a.route as any);
            }}
          >
            <View style={[styles.quickIcon, { backgroundColor: a.color + '15' }]}>
              <Ionicons name={a.icon as any} size={20} color={a.color} />
            </View>
            <Text style={styles.quickLabel}>{a.label}</Text>
          </TouchableOpacity>
        ))}
      </Animated.View>

      {/* Stats Grid */}
      <Animated.View style={[styles.statsGrid, { opacity: statsAnim, transform: [{ translateY: statsAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }]}>
        {stats.map((s, i) => (
          <Card key={i} style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: s.color + '20' }]}>
              <Ionicons name={s.icon as any} size={22} color={s.color} />
            </View>
            <Text style={styles.statValue}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </Card>
        ))}
      </Animated.View>

      {/* Weekly Earnings Chart */}
      <Animated.View style={{ opacity: chartAnim, transform: [{ translateY: chartAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACING.xl, marginBottom: SPACING.md }}>
          <Text style={styles.sectionTitle}>Weekly Earnings</Text>
          <View style={{ backgroundColor: COLORS.success + '15', paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full }}>
            <Text style={{ color: COLORS.success, fontWeight: '800', fontSize: FONTS.sizes.sm }}>+12% ↑</Text>
          </View>
        </View>
        <Card style={styles.chartCard}>
          <View style={styles.chartContainer}>
            {weeklyEarnings.map((val, i) => {
              const barH = (val / maxEarning) * 100;
              const isMax = val === Math.max(...weeklyEarnings);
              return (
                <View key={i} style={styles.barColumn}>
                  <Text style={[styles.barValue, isMax && { color: COLORS.primary, fontWeight: '800' }]}>${val}</Text>
                  <View style={styles.barTrack}>
                    <LinearGradient
                      colors={isMax ? [COLORS.primary, COLORS.primary + '80'] : [COLORS.primary + '40', COLORS.primary + '15']}
                      style={[styles.bar, { height: `${barH}%` }]}
                    />
                  </View>
                  <Text style={[styles.barDay, isMax && { color: COLORS.primary }]}>{days[i]}</Text>
                </View>
              );
            })}
          </View>
        </Card>
      </Animated.View>

      {/* Performance Row */}
      <Animated.View style={{ opacity: chartAnim }}>
        <Text style={[styles.sectionTitle, { marginTop: SPACING.lg, marginBottom: SPACING.sm }]}>Performance</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Card style={{ flex: 1 }}>
            <Text style={{ color: COLORS.textMuted, fontSize: FONTS.sizes.sm, marginBottom: 4 }}>Total Sessions</Text>
            <Text style={{ color: COLORS.textPrimary, fontSize: FONTS.sizes.xxl, fontWeight: '800' }}>{mentorStats.totalSessions}</Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Text style={{ color: COLORS.textMuted, fontSize: FONTS.sizes.sm, marginBottom: 4 }}>Completion Rate</Text>
            <Text style={{ color: COLORS.success, fontSize: FONTS.sizes.xxl, fontWeight: '800' }}>{mentorStats.completionRate}%</Text>
          </Card>
        </View>
      </Animated.View>

      {/* Upcoming Sessions */}
      <Animated.View style={{ opacity: listAnim, transform: [{ translateY: listAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACING.xl, marginBottom: SPACING.md }}>
          <Text style={styles.sectionTitle}>Upcoming Sessions</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/sessions')}><Text style={{ color: COLORS.primary, fontWeight: '700' }}>See All</Text></TouchableOpacity>
        </View>

        {upcomingSessions.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="calendar-outline" size={36} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No upcoming sessions</Text>
            <Text style={{ color: COLORS.textMuted, fontSize: FONTS.sizes.xs, marginTop: 4, textAlign: 'center' }}>Your confirmed bookings will appear here</Text>
          </Card>
        ) : (
          upcomingSessions.map((session) => (
            <Card key={session.id} style={styles.activeSessionCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.warning, marginRight: 8 }} />
                <Text style={{ color: COLORS.warning, fontWeight: '700', fontSize: FONTS.sizes.sm }}>{new Date(session.scheduledAt).toLocaleString()}</Text>
              </View>
              <Text style={{ color: COLORS.textPrimary, fontSize: FONTS.sizes.lg, fontWeight: '700', marginBottom: 4 }}>Live Session</Text>
              <Text style={{ color: COLORS.textMuted, fontSize: FONTS.sizes.sm, marginBottom: SPACING.md }}>with {session.user?.firstName} {session.user?.lastName}</Text>
              <TouchableOpacity
                onPress={() => router.push(`/session/${session.id}`)}
                style={{ backgroundColor: COLORS.primary + '20', padding: SPACING.sm, borderRadius: RADIUS.sm, alignItems: 'center' }}>
                <Text style={{ color: COLORS.primary, fontWeight: '700' }}>Join Meeting Room</Text>
              </TouchableOpacity>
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
  title: { fontSize: 28, fontWeight: '900', color: COLORS.textPrimary, marginBottom: 4 },
  quickRow: { flexDirection: 'row', gap: 10, marginBottom: SPACING.lg },
  quickBtn: { flex: 1, alignItems: 'center' },
  quickIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  quickLabel: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, fontWeight: '600' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { width: '48%' as any, alignItems: 'flex-start', padding: SPACING.lg, paddingVertical: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  statIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  statValue: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary },
  statLabel: { fontSize: FONTS.sizes.sm, color: COLORS.textMuted, marginTop: 4, fontWeight: '500' },
  sectionTitle: { fontSize: FONTS.sizes.lg, fontWeight: '700', color: COLORS.textPrimary },
  chartCard: { padding: SPACING.md },
  chartContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 140 },
  barColumn: { flex: 1, alignItems: 'center', gap: 4 },
  barTrack: { width: 24, height: 100, backgroundColor: COLORS.bgInput, borderRadius: 12, overflow: 'hidden', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 12 },
  barValue: { color: COLORS.textMuted, fontSize: 10, fontWeight: '600' },
  barDay: { color: COLORS.textMuted, fontSize: 10, fontWeight: '600' },
  activeSessionCard: { padding: SPACING.lg, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.primary + '40' },
  emptyCard: { alignItems: 'center', padding: SPACING.xl, backgroundColor: 'rgba(255,255,255,0.02)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  emptyText: { color: COLORS.textMuted, fontSize: FONTS.sizes.md, marginTop: SPACING.sm },
});
