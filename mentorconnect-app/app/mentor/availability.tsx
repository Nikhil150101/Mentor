import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card, Button } from '../../src/components/ui';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';
import api from '../../src/services/api';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const HALF_HOURS = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2);
  const m = i % 2 === 0 ? '00' : '30';
  return `${String(h).padStart(2, '0')}:${m}`;
});

type Slot = {
  id: string;
  dayOfWeek?: number;
  startTime: string;
  endTime: string;
  isBooked: boolean;
};

export default function AvailabilityEditorScreen() {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedDay, setSelectedDay] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('09:30');

  useEffect(() => {
    fetchSlots();
  }, []);

  const fetchSlots = async () => {
    try {
      const res = await api.get('/mentors/me/availability');
      setSlots(res.data || []);
    } catch {} finally { setLoading(false); }
  };

  const addSlot = async () => {
    if (startTime >= endTime) {
      const msg = 'End time must be after start time';
      Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Error', msg);
      return;
    }
    try {
      await api.post('/mentors/availability', {
        slots: [{ dayOfWeek: selectedDay, startTime, endTime }],
      });
      await fetchSlots();
      setAdding(false);
    } catch (e: any) {
      const msg = e.response?.data?.message || 'Failed to add slot';
      Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Error', msg);
    }
  };

  const removeSlot = async (slotId: string) => {
    const doRemove = async () => {
      try {
        await api.delete(`/mentors/availability/${slotId}`);
        setSlots(slots.filter(s => s.id !== slotId));
      } catch {}
    };
    if (Platform.OS === 'web') {
      if (window.confirm('Remove this slot?')) doRemove();
    } else {
      Alert.alert('Remove Slot', 'Are you sure?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: doRemove },
      ]);
    }
  };

  const daySlots = slots.filter(s => s.dayOfWeek === selectedDay);

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
      </TouchableOpacity>
      <Text style={styles.title}>Manage Availability</Text>
      <Text style={styles.subtitle}>Set your weekly recurring time slots</Text>

      {/* Day Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.lg }}>
        {DAYS.map((day, idx) => (
          <TouchableOpacity
            key={idx}
            onPress={() => setSelectedDay(idx)}
            style={[styles.dayTab, selectedDay === idx && styles.dayTabActive]}
          >
            <Text style={[styles.dayTabText, selectedDay === idx && styles.dayTabTextActive]}>
              {day.slice(0, 3)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Current Day Slots */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm }}>
        <Text style={styles.sectionTitle}>{DAYS[selectedDay]}</Text>
        <TouchableOpacity onPress={() => setAdding(!adding)} style={styles.addBtn}>
          <Ionicons name={adding ? 'close' : 'add'} size={20} color={COLORS.primary} />
          <Text style={styles.addBtnText}>{adding ? 'Cancel' : 'Add Slot'}</Text>
        </TouchableOpacity>
      </View>

      {/* Add Slot Form */}
      {adding && (
        <Card style={styles.formCard}>
          <Text style={styles.formLabel}>Start Time</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.sm }}>
            {HALF_HOURS.map((t) => (
              <TouchableOpacity
                key={`s-${t}`}
                onPress={() => setStartTime(t)}
                style={[styles.timeChip, startTime === t && styles.timeChipActive]}
              >
                <Text style={[styles.timeText, startTime === t && { color: '#fff' }]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Text style={styles.formLabel}>End Time</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.md }}>
            {HALF_HOURS.filter(t => t > startTime).map((t) => (
              <TouchableOpacity
                key={`e-${t}`}
                onPress={() => setEndTime(t)}
                style={[styles.timeChip, endTime === t && styles.timeChipActive]}
              >
                <Text style={[styles.timeText, endTime === t && { color: '#fff' }]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Button title="Save Slot" onPress={addSlot} size="sm" />
        </Card>
      )}

      {/* Slot List */}
      {daySlots.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Ionicons name="calendar-outline" size={40} color={COLORS.textMuted} />
          <Text style={styles.emptyText}>No slots for {DAYS[selectedDay]}</Text>
          <Text style={styles.emptyHint}>Tap "Add Slot" to set your hours</Text>
        </Card>
      ) : (
        daySlots.map((slot) => (
          <Card key={slot.id} style={styles.slotCard}>
            <View style={styles.slotRow}>
              <View style={styles.slotTimeBox}>
                <Ionicons name="time-outline" size={18} color={COLORS.primary} />
                <Text style={styles.slotTime}>{slot.startTime} - {slot.endTime}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {slot.isBooked && (
                  <View style={styles.bookedBadge}>
                    <Text style={styles.bookedText}>Booked</Text>
                  </View>
                )}
                {!slot.isBooked && (
                  <TouchableOpacity onPress={() => removeSlot(slot.id)} style={styles.removeBtn}>
                    <Ionicons name="trash-outline" size={16} color={COLORS.error} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </Card>
        ))
      )}

      <View style={{ height: 60 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingHorizontal: SPACING.md, paddingTop: 50 },
  backBtn: { marginBottom: SPACING.sm },
  title: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm, marginBottom: SPACING.lg, marginTop: 2 },
  dayTab: {
    paddingHorizontal: 18, paddingVertical: 10, borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bgCard, marginRight: 8, borderWidth: 1, borderColor: COLORS.border,
  },
  dayTabActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  dayTabText: { color: COLORS.textMuted, fontWeight: '600', fontSize: FONTS.sizes.sm },
  dayTabTextActive: { color: '#fff' },
  sectionTitle: { fontSize: FONTS.sizes.lg, fontWeight: '700', color: COLORS.textPrimary },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primary + '15', paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.md },
  addBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: FONTS.sizes.sm },
  formCard: { marginBottom: SPACING.md },
  formLabel: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, fontWeight: '600', marginBottom: 6 },
  timeChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.md,
    backgroundColor: COLORS.bgCard, marginRight: 6, borderWidth: 1, borderColor: COLORS.border,
  },
  timeChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  timeText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, fontWeight: '600' },
  slotCard: { marginBottom: 8 },
  slotRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  slotTimeBox: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  slotTime: { color: COLORS.textPrimary, fontSize: FONTS.sizes.md, fontWeight: '700' },
  bookedBadge: { backgroundColor: COLORS.warning + '15', paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  bookedText: { color: COLORS.warning, fontSize: FONTS.sizes.xs, fontWeight: '700' },
  removeBtn: { backgroundColor: COLORS.error + '15', padding: 8, borderRadius: RADIUS.sm },
  emptyCard: { alignItems: 'center', padding: SPACING.xl },
  emptyText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.md, fontWeight: '600', marginTop: SPACING.sm },
  emptyHint: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, marginTop: 4 },
});
