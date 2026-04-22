import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Button, Card } from '../../src/components/ui';
import { useAuthStore } from '../../src/store/authStore';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';
import api from '../../src/services/api';

export default function EditProfileScreen() {
  const { user } = useAuthStore();
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [saving, setSaving] = useState(false);

  // Mentor fields
  const [isMentor, setIsMentor] = useState(user?.role === 'MENTOR');
  const [bio, setBio] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [mentorLoaded, setMentorLoaded] = useState(false);

  useEffect(() => {
    if (user?.role === 'MENTOR') {
      (async () => {
        try {
          const res = await api.get('/mentors/me/stats');
          // Try to load mentor profile data
          // Stats endpoint returns avgRating etc, but we need bio/rate from profile
        } catch {}
        try {
          const res = await api.get(`/users/me`);
          if (res.data) {
            setFirstName(res.data.firstName || '');
            setLastName(res.data.lastName || '');
          }
        } catch {}
        setMentorLoaded(true);
      })();
    }
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      // Update user profile
      const res = await api.patch('/users/me', { firstName, lastName });
      
      // Update auth store
      const authStore = useAuthStore.getState();
      if (authStore.user) {
        useAuthStore.setState({
          user: { ...authStore.user, firstName, lastName },
        });
      }

      // Update mentor profile if mentor
      if (isMentor && bio) {
        await api.patch('/mentors/me', {
          bio,
          ...(hourlyRate ? { hourlyRate: Math.round(Number(hourlyRate) * 100) } : {}),
        });
      }

      if (Platform.OS === 'web') {
        window.alert('Profile updated successfully!');
      } else {
        Alert.alert('Success', 'Profile updated successfully!');
      }
      router.back();
    } catch (e: any) {
      const msg = e.response?.data?.message || 'Failed to update profile';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Error', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
      </TouchableOpacity>

      <Text style={styles.title}>Edit Profile</Text>

      {/* Avatar Section */}
      <View style={styles.avatarSection}>
        <Avatar name={`${firstName} ${lastName}`} uri={user?.avatarUrl} size={90} />
        <TouchableOpacity style={styles.changePhotoBtn}>
          <Ionicons name="camera" size={16} color={COLORS.primary} />
          <Text style={styles.changePhotoText}>Change Photo</Text>
        </TouchableOpacity>
      </View>

      {/* Basic Info */}
      <Text style={styles.sectionTitle}>Basic Information</Text>
      <View style={styles.fieldRow}>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>First Name</Text>
          <TextInput
            style={styles.fieldInput}
            value={firstName}
            onChangeText={setFirstName}
            placeholderTextColor={COLORS.textMuted}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Last Name</Text>
          <TextInput
            style={styles.fieldInput}
            value={lastName}
            onChangeText={setLastName}
            placeholderTextColor={COLORS.textMuted}
          />
        </View>
      </View>

      <View style={styles.fieldFull}>
        <Text style={styles.fieldLabel}>Email</Text>
        <View style={[styles.fieldInput, { backgroundColor: COLORS.bgCardLight }]}>
          <Text style={{ color: COLORS.textMuted }}>{user?.email}</Text>
        </View>
      </View>

      {/* Mentor Fields */}
      {isMentor && (
        <>
          <Text style={[styles.sectionTitle, { marginTop: SPACING.xl }]}>Mentor Profile</Text>
          <View style={styles.fieldFull}>
            <Text style={styles.fieldLabel}>Bio</Text>
            <TextInput
              style={[styles.fieldInput, { minHeight: 80, textAlignVertical: 'top' }]}
              value={bio}
              onChangeText={setBio}
              placeholder="Tell users about your expertise..."
              placeholderTextColor={COLORS.textMuted}
              multiline
            />
          </View>
          <View style={styles.fieldFull}>
            <Text style={styles.fieldLabel}>Hourly Rate ($)</Text>
            <TextInput
              style={styles.fieldInput}
              value={hourlyRate}
              onChangeText={setHourlyRate}
              placeholder="e.g. 25"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="numeric"
            />
          </View>
        </>
      )}

      <Button
        title={saving ? 'Saving...' : 'Save Changes'}
        onPress={handleSave}
        loading={saving}
        size="lg"
        style={{ marginTop: SPACING.xl, marginBottom: SPACING.xxl }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingHorizontal: SPACING.md, paddingTop: 50 },
  backBtn: { marginBottom: SPACING.md, padding: 4 },
  title: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary, marginBottom: SPACING.lg },

  avatarSection: { alignItems: 'center', marginBottom: SPACING.xl },
  changePhotoBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.sm },
  changePhotoText: { color: COLORS.primary, fontWeight: '600', fontSize: FONTS.sizes.sm },

  sectionTitle: { color: COLORS.textPrimary, fontSize: FONTS.sizes.lg, fontWeight: '700', marginBottom: SPACING.md },
  fieldRow: { flexDirection: 'row', gap: 12, marginBottom: SPACING.md },
  field: { flex: 1 },
  fieldFull: { marginBottom: SPACING.md },
  fieldLabel: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, fontWeight: '700', textTransform: 'uppercase', marginBottom: 6 },
  fieldInput: {
    backgroundColor: COLORS.bgInput, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md,
    paddingVertical: 12, color: COLORS.textPrimary, fontSize: FONTS.sizes.md,
    borderWidth: 1, borderColor: COLORS.border,
  },
});
