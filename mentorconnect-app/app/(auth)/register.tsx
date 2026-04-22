import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, KeyboardAvoidingView, Platform } from 'react-native';
import { Link, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Input } from '../../src/components/ui';
import { useAuthStore } from '../../src/store/authStore';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';

export default function RegisterScreen() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'USER' | 'MENTOR'>('USER');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuthStore();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 7, useNativeDriver: true })
    ]).start();
  }, []);

  const handleRegister = async () => {
    if (!firstName || !lastName || !email || !password) { setError('All fields are required'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setError(''); setLoading(true);
    try {
      await register({ email, password, firstName, lastName, role });
      if (role === 'MENTOR') router.replace('/(auth)/mentor-onboarding');
      else router.replace('/(tabs)/home');
    } catch (err: any) { setError(err.response?.data?.message || 'Registration failed'); }
    finally { setLoading(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>Join MentorConnect today</Text>

        {/* Role selector */}
        <View style={styles.roleRow}>
          {(['USER', 'MENTOR'] as const).map((r) => (
            <View key={r} style={[styles.roleBtn, role === r && styles.roleBtnActive]}>
              <Ionicons name={r === 'USER' ? 'person' : 'school'} size={20} color={role === r ? COLORS.primary : COLORS.textMuted} />
              <Text style={[styles.roleText, role === r && styles.roleTextActive]} onPress={() => setRole(r)}>
                {r === 'USER' ? 'I need help' : 'I\'m a mentor'}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.nameRow}>
          <Input label="First Name" placeholder="John" value={firstName} onChangeText={setFirstName} containerStyle={{ flex: 1, marginRight: 8 }} />
          <Input label="Last Name" placeholder="Doe" value={lastName} onChangeText={setLastName} containerStyle={{ flex: 1 }} />
        </View>

        <Input label="Email" placeholder="your@email.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" icon={<Ionicons name="mail-outline" size={20} color={COLORS.textMuted} />} />

        <Input label="Password" placeholder="Min 8 characters" value={password} onChangeText={setPassword} secureTextEntry icon={<Ionicons name="lock-closed-outline" size={20} color={COLORS.textMuted} />} />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button title="Create Account" onPress={handleRegister} loading={loading} size="lg" style={{ marginTop: SPACING.sm }} />

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Link href="/(auth)/login" style={styles.footerLink}>Sign In</Link>
        </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: SPACING.lg, paddingTop: 60, backgroundColor: COLORS.bgDark },
  title: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: FONTS.sizes.md, color: COLORS.textSecondary, marginBottom: SPACING.lg },
  roleRow: { flexDirection: 'row', gap: 12, marginBottom: SPACING.lg },
  roleBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: RADIUS.md, backgroundColor: COLORS.bgCard,
    borderWidth: 1.5, borderColor: COLORS.border,
  },
  roleBtnActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(108,99,255,0.1)' },
  roleText: { color: COLORS.textMuted, fontWeight: '600', fontSize: FONTS.sizes.sm },
  roleTextActive: { color: COLORS.primary },
  nameRow: { flexDirection: 'row' },
  error: { color: COLORS.error, fontSize: FONTS.sizes.sm, textAlign: 'center', marginBottom: SPACING.sm },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.xl },
  footerText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.md },
  footerLink: { color: COLORS.primary, fontSize: FONTS.sizes.md, fontWeight: '700' },
});
