import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar, Card, Button } from '../../src/components/ui';
import PreSessionChat from '../../src/components/mentor/PreSessionChat';
import { COLORS, FONTS, SPACING, RADIUS, DURATIONS } from '../../src/constants';
import api from '../../src/services/api';

export default function MentorDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [mentor, setMentor] = useState<any>(null);
  const [slots, setSlots] = useState<any[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [duration, setDuration] = useState(30);
  const [reviews, setReviews] = useState<any[]>([]);
  const [showChat, setShowChat] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [mentorRes, slotsRes, reviewsRes] = await Promise.all([
          api.get(`/mentors/${id}`),
          api.get(`/mentors/${id}/availability`),
          api.get(`/reviews/mentor/${id}`),
        ]);
        setMentor(mentorRes.data);
        setSlots(slotsRes.data);
        setReviews(reviewsRes.data.data || []);
      } catch {}
    })();
  }, [id]);

  if (!mentor) return <View style={styles.container} />;

  const price = Math.round((mentor.hourlyRate / 60) * duration);

  const handleBook = () => {
    if (!selectedSlot) return;
    router.push({ pathname: '/booking/[slotId]', params: { slotId: selectedSlot, duration: String(duration), mentorId: id!, price: String(price) } });
  };

  return (
    <ScrollView style={styles.container}>
      {/* Back button */}
      <TouchableOpacity style={styles.back} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
      </TouchableOpacity>

      {/* Mentor Header */}
      <View style={styles.header}>
        <Avatar
          name={`${mentor.user.firstName} ${mentor.user.lastName}`}
          uri={mentor.user.avatarUrl}
          size={90}
          showOnline
          isOnline={mentor.isOnline}
        />
        <Text style={styles.name}>{mentor.user.firstName} {mentor.user.lastName}</Text>
        <View style={styles.ratingRow}>
          <Ionicons name="star" size={16} color={COLORS.star} />
          <Text style={styles.rating}>{mentor.avgRating.toFixed(1)} ({mentor.totalReviews} reviews)</Text>
        </View>
        <Text style={styles.bio}>{mentor.bio}</Text>
      </View>

      {/* Skills */}
      <Text style={styles.sectionTitle}>Skills</Text>
      <View style={styles.skillsRow}>
        {mentor.skills?.map((s: any) => (
          <View key={s.id} style={styles.skillChip}>
            <Text style={styles.skillText}>{s.name}</Text>
          </View>
        ))}
      </View>

      {/* Duration */}
      <Text style={styles.sectionTitle}>Select Duration</Text>
      <View style={styles.durationRow}>
        {DURATIONS.map((d) => (
          <TouchableOpacity
            key={d.value}
            style={[styles.durCard, duration === d.value && { borderColor: d.color }]}
            onPress={() => setDuration(d.value)}
          >
            <Text style={[styles.durValue, duration === d.value && { color: d.color }]}>{d.label}</Text>
            <Text style={styles.durPrice}>${((mentor.hourlyRate / 60) * d.value / 100).toFixed(0)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Availability */}
      <Text style={styles.sectionTitle}>Available Slots</Text>
      {slots.length === 0 ? (
        <Card style={{ alignItems: 'center', padding: SPACING.lg }}>
          <Text style={{ color: COLORS.textMuted }}>No slots available</Text>
        </Card>
      ) : (
        <View style={styles.slotsGrid}>
          {slots.map((slot) => (
            <TouchableOpacity
              key={slot.id}
              style={[styles.slotChip, selectedSlot === slot.id && styles.slotChipActive]}
              onPress={() => setSelectedSlot(slot.id)}
            >
              <Text style={[styles.slotTime, selectedSlot === slot.id && { color: '#fff' }]}>
                {slot.startTime} - {slot.endTime}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Reviews */}
      {reviews.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Reviews</Text>
          {reviews.slice(0, 3).map((r: any) => (
            <Card key={r.id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <Avatar name={`${r.user.firstName} ${r.user.lastName}`} uri={r.user.avatarUrl} size={32} />
                <View style={{ marginLeft: 8, flex: 1 }}>
                  <Text style={styles.reviewerName}>{r.user.firstName}</Text>
                  <View style={{ flexDirection: 'row' }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Ionicons key={star} name="star" size={12} color={star <= r.rating ? COLORS.star : COLORS.border} />
                    ))}
                  </View>
                </View>
              </View>
              {r.comment && <Text style={styles.reviewComment}>{r.comment}</Text>}
            </Card>
          ))}
        </>
      )}

      {/* Pre-session Chat Button */}
      <TouchableOpacity style={styles.chatBtn} onPress={() => setShowChat(true)} activeOpacity={0.8}>
        <Ionicons name="chatbubble-ellipses" size={18} color={COLORS.primary} />
        <Text style={styles.chatBtnText}>Message Mentor First</Text>
        <Text style={styles.chatBtnSub}>Ask questions before booking</Text>
      </TouchableOpacity>

      {/* Book Button */}
      <LinearGradient colors={[COLORS.bgCard, COLORS.bgDark]} style={styles.footer}>
        <View style={styles.footerRow}>
          <View>
            <Text style={styles.footerLabel}>Total</Text>
            <Text style={styles.footerPrice}>${(price / 100).toFixed(2)}</Text>
          </View>
          <Button
            title="Book Session"
            onPress={handleBook}
            disabled={!selectedSlot}
            size="lg"
            style={{ flex: 1, marginLeft: SPACING.md }}
          />
        </View>
      </LinearGradient>

      {/* Pre-session Chat Modal */}
      <Modal visible={showChat} animationType="slide" presentationStyle="pageSheet">
        <PreSessionChat
          mentorId={mentor.user.id}
          mentorName={`${mentor.user.firstName} ${mentor.user.lastName}`}
          onClose={() => setShowChat(false)}
        />
      </Modal>

      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingHorizontal: SPACING.md, paddingTop: 50 },
  back: { marginBottom: SPACING.md },
  header: { alignItems: 'center', marginBottom: SPACING.xl },
  name: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary, marginTop: SPACING.md },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  rating: { color: COLORS.textSecondary, fontSize: FONTS.sizes.md, marginLeft: 4 },
  bio: { color: COLORS.textSecondary, fontSize: FONTS.sizes.md, textAlign: 'center', marginTop: SPACING.sm, lineHeight: 22 },
  sectionTitle: { fontSize: FONTS.sizes.lg, fontWeight: '700', color: COLORS.textPrimary, marginTop: SPACING.lg, marginBottom: SPACING.sm },
  skillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: { backgroundColor: COLORS.bgCardLight, paddingHorizontal: 14, paddingVertical: 6, borderRadius: RADIUS.full },
  skillText: { color: COLORS.primary, fontSize: FONTS.sizes.sm, fontWeight: '600' },
  durationRow: { flexDirection: 'row', gap: 10 },
  durCard: {
    flex: 1, backgroundColor: COLORS.bgCard, borderRadius: RADIUS.md,
    paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.border,
  },
  durValue: { color: COLORS.textPrimary, fontWeight: '700', fontSize: FONTS.sizes.md },
  durPrice: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, marginTop: 2 },
  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotChip: { backgroundColor: COLORS.bgCard, paddingHorizontal: 16, paddingVertical: 10, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border },
  slotChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  slotTime: { color: COLORS.textSecondary, fontWeight: '600', fontSize: FONTS.sizes.sm },
  reviewCard: { marginBottom: SPACING.sm },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  reviewerName: { color: COLORS.textPrimary, fontWeight: '600', fontSize: FONTS.sizes.sm },
  reviewComment: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, lineHeight: 20 },
  footer: { paddingVertical: SPACING.md, marginTop: SPACING.lg },
  footerRow: { flexDirection: 'row', alignItems: 'center' },
  footerLabel: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm },
  footerPrice: { color: COLORS.secondary, fontSize: FONTS.sizes.xxl, fontWeight: '800' },
  chatBtn: {
    flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8,
    backgroundColor: COLORS.primary + '10', borderRadius: RADIUS.md,
    padding: SPACING.md, marginTop: SPACING.md,
    borderWidth: 1, borderColor: COLORS.primary + '25',
  },
  chatBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: FONTS.sizes.md },
  chatBtnSub: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, width: '100%', marginTop: -4 },
});
