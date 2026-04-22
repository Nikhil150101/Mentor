import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Platform, KeyboardAvoidingView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Input } from '../../src/components/ui';
import { COLORS, FONTS, SPACING } from '../../src/constants';
import api from '../../src/services/api';

export default function MentorOnboardingScreen() {
  const [bio, setBio] = useState('Senior Software Engineer with 10 years of experience.');
  const [hourlyRate, setHourlyRate] = useState('50');
  const [skillsStr, setSkillsStr] = useState('React, TypeScript, Node.js');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleComplete = async () => {
    if (!bio || !hourlyRate || !skillsStr) {
      setError('Please fill out all fields to proceed.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const skillsArr = skillsStr.split(',').map((s) => ({
        name: s.trim(),
        category: 'Programming', 
      })).filter(s => s.name.length > 0);

      const rateInCents = parseInt(hourlyRate, 10) * 100;

      await api.post('/mentors/apply', {
        bio,
        hourlyRate: rateInCents,
        skills: skillsArr,
      });

      router.replace('/(tabs)/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to finish mentor setup. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerIcon}>
          <Ionicons name="rocket" size={40} color={COLORS.primary} />
        </View>
        <Text style={styles.title}>Welcome, Mentor!</Text>
        <Text style={styles.subtitle}>Let's set up your public profile to start accepting sessions.</Text>

        <View style={styles.form}>
          <Input
            label="Professional Bio"
            placeholder="Tell us about your experience..."
            value={bio}
            onChangeText={setBio}
            multiline
            numberOfLines={4}
            style={{ minHeight: 100, textAlignVertical: 'top' }}
          />

          <Input
            label="Hourly Rate ($ USD)"
            placeholder="50"
            value={hourlyRate}
            onChangeText={setHourlyRate}
            keyboardType="numeric"
            icon={<Ionicons name="cash-outline" size={20} color={COLORS.textMuted} />}
          />

          <Input
            label="Skills (Comma separated)"
            placeholder="Java, Python, System Design"
            value={skillsStr}
            onChangeText={setSkillsStr}
            icon={<Ionicons name="pricetags-outline" size={20} color={COLORS.textMuted} />}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Button 
            title="Complete Setup" 
            onPress={handleComplete} 
            loading={loading} 
            size="lg" 
            style={{ marginTop: SPACING.md }} 
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: SPACING.lg, paddingTop: 60, backgroundColor: COLORS.bgDark },
  headerIcon: { alignSelf: 'center', marginBottom: SPACING.md, backgroundColor: 'rgba(108,99,255,0.1)', padding: 16, borderRadius: 40 },
  title: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center' },
  subtitle: { fontSize: FONTS.sizes.md, color: COLORS.textSecondary, textAlign: 'center', marginBottom: SPACING.xl, marginTop: 8 },
  form: { flex: 1 },
  error: { color: COLORS.error, fontSize: FONTS.sizes.sm, textAlign: 'center', marginVertical: SPACING.sm },
});
