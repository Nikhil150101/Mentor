import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, RefreshControl, Animated, ActivityIndicator, Alert, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar, Card } from '../../src/components/ui';
import { HomeSkeleton } from '../../src/components/ui/Skeleton';
import { useAuthStore } from '../../src/store/authStore';
import { COLORS, FONTS, SPACING, RADIUS, CATEGORIES } from '../../src/constants';
import api from '../../src/services/api';

export default function HomeScreen() {
  const user = useAuthStore((s) => s.user);
  const [search, setSearch] = useState('');
  const [mentors, setMentors] = useState<any[]>([]);
  const [recommended, setRecommended] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [recentSessions, setRecentSessions] = useState<any[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [instantLoading, setInstantLoading] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const fetchMentors = async (params?: { skill?: string; category?: string }) => {
    try {
      const queryParams: any = { limit: 20 };
      if (params?.skill || search) queryParams.skill = params?.skill || search;
      if (params?.category || selectedCategory) queryParams.category = params?.category || selectedCategory;
      if (onlineOnly) queryParams.isOnline = true;
      const res = await api.get('/mentors', { params: queryParams });
      setMentors(res.data.data || []);
    } catch (error) {
      console.error('Failed to fetch mentors:', error);
    }
  };

  const fetchRecommendations = async () => {
    try {
      const res = await api.get('/mentors/recommended', { params: { limit: 4 } });
      setRecommended(Array.isArray(res.data) ? res.data : []);
    } catch {
      // Recommendations are optional, don't block
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await api.get('/bookings?limit=3');
      const completed = (res.data.data || []).filter((b: any) => b.status === 'COMPLETED');
      setRecentSessions(completed.slice(0, 3));
    } catch {}
  };

  useEffect(() => {
    Promise.all([fetchMentors(), fetchRecommendations(), fetchHistory()]).then(() => {
      setLoading(false);
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
    });
    try {
      const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('mentor_favorites') : null;
      if (stored) setFavorites(JSON.parse(stored));
    } catch {}
  }, []);

  useEffect(() => { fetchMentors(); }, [selectedCategory, onlineOnly]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (search.length >= 2 || search.length === 0) fetchMentors();
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchMentors(), fetchRecommendations()]);
    setRefreshing(false);
  };

  const toggleFavorite = (mentorId: string) => {
    const updated = favorites.includes(mentorId) ? favorites.filter((id) => id !== mentorId) : [...favorites, mentorId];
    setFavorites(updated);
    try { localStorage.setItem('mentor_favorites', JSON.stringify(updated)); } catch {}
  };

  const handleInstantCall = async () => {
    setInstantLoading(true);
    try {
      const res = await api.get('/mentors/instant-call', { params: selectedCategory ? { category: selectedCategory } : {} });
      const mentor = res.data;
      router.push(`/mentor/${mentor.id}` as any);
    } catch (e: any) {
      const msg = e.response?.data?.message || 'No mentors available right now';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('No Mentors', msg);
    } finally {
      setInstantLoading(false);
    }
  };

  const clearFilters = () => { setSearch(''); setSelectedCategory(''); setOnlineOnly(false); };
  const hasFilters = search || selectedCategory || onlineOnly;

  if (loading) return <View style={{ flex: 1, backgroundColor: COLORS.bgDark }}><HomeSkeleton /></View>;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
    >
      <Animated.View style={{ opacity: fadeAnim }}>
        {/* Greeting */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {user?.firstName} 👋</Text>
            <Text style={styles.tagline}>Find your expert mentor</Text>
          </View>
          <Avatar name={`${user?.firstName} ${user?.lastName}`} uri={user?.avatarUrl} size={44} />
        </View>

        {/* Search */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color={COLORS.textMuted} />
          <TextInput style={styles.searchInput} placeholder="Search mentors, skills..."
            placeholderTextColor={COLORS.textMuted} value={search} onChangeText={setSearch} />
          {search ? <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={20} color={COLORS.textMuted} /></TouchableOpacity> : null}
        </View>

        {/* Filters */}
        <View style={styles.filterRow}>
          <TouchableOpacity style={[styles.filterChip, onlineOnly && styles.filterChipActive]} onPress={() => setOnlineOnly(!onlineOnly)}>
            <View style={[styles.onlineDot, onlineOnly && { backgroundColor: COLORS.success }]} />
            <Text style={[styles.filterChipText, onlineOnly && { color: COLORS.success }]}>Online Only</Text>
          </TouchableOpacity>
          {hasFilters && <TouchableOpacity onPress={clearFilters} style={styles.clearBtn}><Text style={styles.clearBtnText}>Clear Filters</Text></TouchableOpacity>}
        </View>

        {/* Instant Call Card */}
        <TouchableOpacity onPress={handleInstantCall} activeOpacity={0.85} disabled={instantLoading}>
          <LinearGradient colors={['#FF6B6B', '#EE5A24']} style={styles.instantCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <View style={styles.instantRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.instantTitle}>⚡ Instant Call</Text>
                <Text style={styles.instantSub}>Auto-connect with the best available mentor now</Text>
              </View>
              {instantLoading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Ionicons name="arrow-forward-circle" size={36} color="rgba(255,255,255,0.9)" />
              }
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Recommended For You */}
        {recommended.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>🎯 Recommended for You</Text>
              <View style={styles.aiBadge}><Ionicons name="sparkles" size={12} color={COLORS.primary} /><Text style={styles.aiBadgeText}>AI Match</Text></View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.lg }}>
              {recommended.map((m) => (
                <TouchableOpacity key={m.id} onPress={() => router.push(`/mentor/${m.id}`)} activeOpacity={0.8}>
                  <Card style={styles.recCard}>
                    <View style={styles.recBadgeRow}>
                      {m.matchScore >= 70 && <View style={styles.bestMatchBadge}><Ionicons name="trophy" size={10} color="#FFD700" /><Text style={styles.bestMatchText}>Best Match</Text></View>}
                    </View>
                    <Avatar name={`${m.user.firstName} ${m.user.lastName}`} uri={m.user.avatarUrl} size={48} showOnline isOnline={m.isOnline} />
                    <Text style={styles.recName}>{m.user.firstName}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                      <Ionicons name="star" size={12} color={COLORS.star} />
                      <Text style={styles.recRating}>{m.avgRating.toFixed(1)}</Text>
                    </View>
                    <Text style={styles.recPrice}>${(m.hourlyRate / 100).toFixed(0)}/hr</Text>
                    {m.matchScore && <Text style={styles.matchScore}>{m.matchScore}% match</Text>}
                  </Card>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}

        {/* Quick Stats */}
        <LinearGradient colors={[COLORS.primary, '#4A46B8']} style={styles.statsCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={styles.statsRow}>
            <View style={styles.statItem}><Text style={styles.statNumber}>{mentors.filter(m => m.isOnline).length}+</Text><Text style={styles.statLabel}>Online Now</Text></View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}><Text style={styles.statNumber}>15 min</Text><Text style={styles.statLabel}>Quick Sessions</Text></View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}><Text style={styles.statNumber}>⭐ 4.9</Text><Text style={styles.statLabel}>Avg Rating</Text></View>
          </View>
        </LinearGradient>

        {/* Categories */}
        <Text style={styles.sectionTitle}>Browse Categories</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity key={cat.id} style={[styles.categoryChip, selectedCategory === cat.name && styles.categoryChipActive]}
              onPress={() => setSelectedCategory(selectedCategory === cat.name ? '' : cat.name)}>
              <View style={[styles.categoryIcon, { backgroundColor: cat.color + '20' }]}><Ionicons name={cat.icon as any} size={22} color={cat.color} /></View>
              <Text style={[styles.categoryName, selectedCategory === cat.name && { color: COLORS.primary, fontWeight: '700' }]}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Your Session History */}
        {recentSessions.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>📋 Your History</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/sessions')}>
                <Text style={{ color: COLORS.primary, fontWeight: '700', fontSize: FONTS.sizes.sm }}>See All</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.lg }}>
              {recentSessions.map((s) => (
                <Card key={s.id} style={{ width: 180, marginRight: 10, padding: SPACING.sm }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.success }} />
                    <Text style={{ color: COLORS.success, fontSize: 10, fontWeight: '700' }}>COMPLETED</Text>
                  </View>
                  <Text style={{ color: COLORS.textPrimary, fontWeight: '700', fontSize: FONTS.sizes.sm }} numberOfLines={1}>
                    {s.mentor?.user?.firstName || 'Mentor'} {s.mentor?.user?.lastName || ''}
                  </Text>
                  <Text style={{ color: COLORS.textMuted, fontSize: 10, marginTop: 2 }}>
                    {new Date(s.scheduledAt).toLocaleDateString()} • {s.duration}min
                  </Text>
                </Card>
              ))}
            </ScrollView>
          </>
        )}

        {/* Mentor List */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{selectedCategory ? selectedCategory + ' Mentors' : 'Featured Mentors'}</Text>
          <Text style={styles.resultCount}>{mentors.length} found</Text>
        </View>

        {mentors.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="people-outline" size={40} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>{hasFilters ? 'No mentors match your filters' : 'No mentors online right now'}</Text>
            <Text style={styles.emptySubtext}>{hasFilters ? 'Try adjusting your search' : 'Pull to refresh'}</Text>
          </Card>
        ) : (
          mentors.map((mentor) => (
            <TouchableOpacity key={mentor.id} onPress={() => router.push(`/mentor/${mentor.id}`)} activeOpacity={0.8}>
              <Card style={styles.mentorCard} variant="elevated">
                <View style={styles.mentorRow}>
                  <Avatar name={`${mentor.user.firstName} ${mentor.user.lastName}`} uri={mentor.user.avatarUrl} size={56} showOnline isOnline={mentor.isOnline} />
                  <View style={styles.mentorInfo}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.mentorName}>{mentor.user.firstName} {mentor.user.lastName}</Text>
                      {mentor.totalSessions >= 10 && <View style={styles.verifiedBadge}><Ionicons name="shield-checkmark" size={12} color={COLORS.primary} /></View>}
                    </View>
                    <View style={styles.ratingRow}>
                      <Ionicons name="star" size={14} color={COLORS.star} />
                      <Text style={styles.ratingText}>{mentor.avgRating.toFixed(1)} ({mentor.totalReviews})</Text>
                      <Text style={styles.sessionCount}>• {mentor.totalSessions} sessions</Text>
                    </View>
                    <View style={styles.skillsRow}>
                      {mentor.skills?.slice(0, 3).map((s: any) => (
                        <View key={s.id} style={styles.skillChip}><Text style={styles.skillText}>{s.name}</Text></View>
                      ))}
                    </View>
                  </View>
                  <View style={styles.priceCol}>
                    <TouchableOpacity onPress={(e) => { e.stopPropagation(); toggleFavorite(mentor.id); }} style={styles.favBtn}>
                      <Ionicons name={favorites.includes(mentor.id) ? 'heart' : 'heart-outline'} size={20} color={favorites.includes(mentor.id) ? COLORS.error : COLORS.textMuted} />
                    </TouchableOpacity>
                    <Text style={styles.price}>${(mentor.hourlyRate / 100).toFixed(0)}</Text>
                    <Text style={styles.priceUnit}>/hr</Text>
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          ))
        )}
        <View style={{ height: 30 }} />
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingHorizontal: SPACING.md, paddingTop: 50 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg },
  greeting: { fontSize: FONTS.sizes.xl, fontWeight: '700', color: COLORS.textPrimary },
  tagline: { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary, marginTop: 2 },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.bgInput, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: 12, marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.border },
  searchInput: { flex: 1, color: COLORS.textPrimary, marginLeft: SPACING.sm, fontSize: FONTS.sizes.md },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.full, backgroundColor: COLORS.bgCard, borderWidth: 1, borderColor: COLORS.border },
  filterChipActive: { borderColor: COLORS.success, backgroundColor: COLORS.success + '10' },
  filterChipText: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, fontWeight: '600' },
  onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.textMuted },
  clearBtn: { marginLeft: 'auto' },
  clearBtnText: { color: COLORS.primary, fontSize: FONTS.sizes.xs, fontWeight: '600' },

  // Instant Call
  instantCard: { borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.lg },
  instantRow: { flexDirection: 'row', alignItems: 'center' },
  instantTitle: { fontSize: FONTS.sizes.lg, fontWeight: '800', color: '#fff' },
  instantSub: { fontSize: FONTS.sizes.xs, color: 'rgba(255,255,255,0.7)', marginTop: 2 },

  // Recommendations
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  sectionTitle: { fontSize: FONTS.sizes.lg, fontWeight: '700', color: COLORS.textPrimary },
  aiBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primary + '15', paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  aiBadgeText: { color: COLORS.primary, fontSize: FONTS.sizes.xs, fontWeight: '700' },
  recCard: { width: 140, alignItems: 'center', padding: SPACING.md, marginRight: SPACING.sm },
  recBadgeRow: { position: 'absolute', top: 8, right: 8 },
  bestMatchBadge: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: '#FFD700' + '20', paddingHorizontal: 6, paddingVertical: 2, borderRadius: RADIUS.sm },
  bestMatchText: { fontSize: 9, color: '#FFD700', fontWeight: '800' },
  recName: { color: COLORS.textPrimary, fontSize: FONTS.sizes.sm, fontWeight: '700', marginTop: 6 },
  recRating: { color: COLORS.textSecondary, fontSize: FONTS.sizes.xs },
  recPrice: { color: COLORS.secondary, fontSize: FONTS.sizes.sm, fontWeight: '800', marginTop: 2 },
  matchScore: { color: COLORS.primary, fontSize: 10, fontWeight: '700', marginTop: 2 },

  // Stats
  statsCard: { borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.lg },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  statItem: { alignItems: 'center' },
  statNumber: { fontSize: FONTS.sizes.xl, fontWeight: '800', color: '#fff' },
  statLabel: { fontSize: FONTS.sizes.xs, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)' },

  // Categories
  categoryScroll: { marginBottom: SPACING.lg },
  categoryChip: { alignItems: 'center', marginRight: SPACING.md, width: 70 },
  categoryChipActive: { opacity: 1 },
  categoryIcon: { width: 52, height: 52, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  categoryName: { fontSize: FONTS.sizes.xs, color: COLORS.textSecondary, textAlign: 'center' },
  resultCount: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm },

  // Mentor cards
  mentorCard: { marginBottom: SPACING.md },
  mentorRow: { flexDirection: 'row', alignItems: 'center' },
  mentorInfo: { flex: 1, marginLeft: SPACING.md },
  mentorName: { fontSize: FONTS.sizes.md, fontWeight: '700', color: COLORS.textPrimary },
  verifiedBadge: { backgroundColor: COLORS.primary + '20', width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  ratingText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, marginLeft: 4 },
  sessionCount: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, marginLeft: 4 },
  skillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6 },
  skillChip: { backgroundColor: COLORS.bgCardLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.sm },
  skillText: { color: COLORS.primary, fontSize: FONTS.sizes.xs, fontWeight: '600' },
  priceCol: { alignItems: 'flex-end' },
  favBtn: { padding: 4, marginBottom: 4 },
  price: { fontSize: FONTS.sizes.xl, fontWeight: '800', color: COLORS.secondary },
  priceUnit: { fontSize: FONTS.sizes.xs, color: COLORS.textMuted },
  emptyCard: { alignItems: 'center', padding: SPACING.xl },
  emptyText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.md, marginTop: SPACING.sm },
  emptySubtext: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, marginTop: 4 },
});
