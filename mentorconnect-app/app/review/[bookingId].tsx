import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Animated,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, Card } from '../../src/components/ui';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';
import api from '../../src/services/api';

const TAGS = ['Helpful', 'Knowledgeable', 'Patient', 'Clear Explanations', 'Great Listener', 'Problem Solver'];

export default function ReviewScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const successAnim = useRef(new Animated.Value(0)).current;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async () => {
    if (rating === 0) return;
    setLoading(true);
    try {
      await api.post('/reviews', {
        bookingId,
        rating,
        comment: comment.trim() || undefined,
        tags: selectedTags.map((t) => t.toLowerCase()),
      });
      setSuccess(true);
      Animated.spring(successAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 40,
        friction: 7,
      }).start();
    } catch (e: any) {
      const msg = e.response?.data?.message || 'Failed to submit review';
      alert(msg);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <View style={styles.successContainer}>
        <Animated.View style={{
          opacity: successAnim,
          transform: [{ scale: successAnim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
        }}>
          <LinearGradient colors={[COLORS.success + '20', COLORS.bgCard]} style={styles.successCircle}>
            <Ionicons name="checkmark-circle" size={72} color={COLORS.success} />
          </LinearGradient>
          <Text style={styles.successTitle}>Review Submitted! 🎉</Text>
          <Text style={styles.successText}>Thank you for your feedback</Text>
          <Button
            title="Back to Sessions"
            onPress={() => router.replace('/(tabs)/sessions')}
            size="lg"
            style={{ marginTop: SPACING.xl, width: '100%' }}
          />
        </Animated.View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
      </TouchableOpacity>

      <Text style={styles.title}>Rate Your Session</Text>
      <Text style={styles.subtitle}>How was your experience?</Text>

      {/* Star Rating */}
      <View style={styles.starsRow}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity key={star} onPress={() => setRating(star)} activeOpacity={0.7}>
            <Ionicons
              name={star <= rating ? 'star' : 'star-outline'}
              size={44}
              color={star <= rating ? COLORS.star : COLORS.textMuted}
              style={{ marginHorizontal: 4 }}
            />
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.ratingLabel}>
        {rating === 0 ? 'Tap a star to rate' :
         rating <= 2 ? 'Could be better' :
         rating <= 3 ? 'It was okay' :
         rating === 4 ? 'Great session!' : 'Outstanding! 🌟'}
      </Text>

      {/* Tags */}
      <Text style={styles.sectionTitle}>What stood out?</Text>
      <View style={styles.tagsRow}>
        {TAGS.map((tag) => (
          <TouchableOpacity
            key={tag}
            style={[styles.tagChip, selectedTags.includes(tag) && styles.tagChipActive]}
            onPress={() => toggleTag(tag)}
          >
            <Text style={[styles.tagText, selectedTags.includes(tag) && styles.tagTextActive]}>
              {tag}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Comment */}
      <Text style={styles.sectionTitle}>Additional Comments (optional)</Text>
      <TextInput
        style={styles.commentInput}
        value={comment}
        onChangeText={setComment}
        placeholder="Share your experience..."
        placeholderTextColor={COLORS.textMuted}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
      />

      <Button
        title="Submit Review"
        onPress={handleSubmit}
        loading={loading}
        disabled={rating === 0}
        size="lg"
        style={{ marginTop: SPACING.xl, marginBottom: SPACING.xxl }}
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
  subtitle: { fontSize: FONTS.sizes.md, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4, marginBottom: SPACING.xl },

  starsRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: SPACING.sm },
  ratingLabel: { color: COLORS.textMuted, fontSize: FONTS.sizes.md, textAlign: 'center', marginBottom: SPACING.xl },

  sectionTitle: { color: COLORS.textPrimary, fontSize: FONTS.sizes.lg, fontWeight: '700', marginBottom: SPACING.sm },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: SPACING.xl },
  tagChip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: RADIUS.full,
    backgroundColor: COLORS.bgCard, borderWidth: 1, borderColor: COLORS.border,
  },
  tagChipActive: { backgroundColor: COLORS.primary + '20', borderColor: COLORS.primary },
  tagText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, fontWeight: '600' },
  tagTextActive: { color: COLORS.primary },

  commentInput: {
    backgroundColor: COLORS.bgInput, borderRadius: RADIUS.md, padding: SPACING.md,
    color: COLORS.textPrimary, fontSize: FONTS.sizes.sm, minHeight: 100,
    borderWidth: 1, borderColor: COLORS.border, lineHeight: 22,
  },
});
