import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card, Button, Input } from '../src/components/ui';
import { useAuthStore } from '../src/store/authStore';
import { COLORS, FONTS, SPACING, RADIUS } from '../src/constants';
import api from '../src/services/api';

export default function SettingsScreen() {
  const { user, logout } = useAuthStore();
  const [notifications, setNotifications] = useState({
    sessionReminders: true,
    chatMessages: true,
    promotions: false,
    emailDigest: true,
  });
  const [changingPw, setChangingPw] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  const doAlert = (title: string, msg: string) => {
    if (Platform.OS === 'web') window.alert(`${title}: ${msg}`);
    else Alert.alert(title, msg);
  };

  const handleChangePassword = async () => {
    if (newPw.length < 6) return doAlert('Error', 'Password must be at least 6 characters');
    setPwLoading(true);
    try {
      await api.patch('/users/me/password', { currentPassword: currentPw, newPassword: newPw });
      doAlert('Success', 'Password changed successfully');
      setChangingPw(false);
      setCurrentPw('');
      setNewPw('');
    } catch (e: any) {
      doAlert('Error', e.response?.data?.message || 'Failed to change password');
    } finally {
      setPwLoading(false);
    }
  };

  const handleDeleteAccount = () => {
    const doDelete = async () => {
      try {
        await api.delete('/users/me');
        logout();
        router.replace('/(auth)/login');
      } catch (e: any) {
        doAlert('Error', e.response?.data?.message || 'Failed to delete account');
      }
    };
    if (Platform.OS === 'web') {
      if (window.confirm('Delete your account? This action is irreversible.')) doDelete();
    } else {
      Alert.alert('Delete Account', 'This action is irreversible. Are you sure?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
      </TouchableOpacity>
      <Text style={styles.title}>Settings</Text>

      {/* Notification Preferences */}
      <Text style={styles.sectionTitle}>Notifications</Text>
      <Card style={styles.settingsCard}>
        {([
          { key: 'sessionReminders', icon: 'notifications', label: 'Session Reminders' },
          { key: 'chatMessages', icon: 'chatbubble', label: 'Chat Messages' },
          { key: 'promotions', icon: 'megaphone', label: 'Promotions & Offers' },
          { key: 'emailDigest', icon: 'mail', label: 'Weekly Email Digest' },
        ] as const).map((item, idx) => (
          <View key={item.key} style={[styles.settingRow, idx < 3 && styles.settingRowBorder]}>
            <View style={styles.settingLeft}>
              <Ionicons name={item.icon as any} size={20} color={COLORS.primary} />
              <Text style={styles.settingLabel}>{item.label}</Text>
            </View>
            <Switch
              value={notifications[item.key]}
              onValueChange={(val) => setNotifications(p => ({ ...p, [item.key]: val }))}
              trackColor={{ false: COLORS.bgInput, true: COLORS.primary + '50' }}
              thumbColor={notifications[item.key] ? COLORS.primary : COLORS.textMuted}
            />
          </View>
        ))}
      </Card>

      {/* Account Security */}
      <Text style={styles.sectionTitle}>Account Security</Text>
      <Card style={styles.settingsCard}>
        <TouchableOpacity style={styles.settingRow} onPress={() => setChangingPw(!changingPw)}>
          <View style={styles.settingLeft}>
            <Ionicons name="lock-closed" size={20} color={COLORS.warning} />
            <Text style={styles.settingLabel}>Change Password</Text>
          </View>
          <Ionicons name={changingPw ? 'chevron-up' : 'chevron-forward'} size={18} color={COLORS.textMuted} />
        </TouchableOpacity>
        {changingPw && (
          <View style={styles.pwSection}>
            <Input placeholder="Current Password" value={currentPw} onChangeText={setCurrentPw} secureTextEntry />
            <Input placeholder="New Password" value={newPw} onChangeText={setNewPw} secureTextEntry style={{ marginTop: 8 }} />
            <Button title="Update Password" onPress={handleChangePassword} loading={pwLoading} size="sm"
              style={{ marginTop: SPACING.sm, alignSelf: 'flex-start' }} />
          </View>
        )}
      </Card>

      {/* App Info */}
      <Text style={styles.sectionTitle}>About</Text>
      <Card style={styles.settingsCard}>
        <View style={[styles.settingRow, styles.settingRowBorder]}>
          <Text style={styles.settingLabel}>Version</Text>
          <Text style={styles.settingValue}>1.0.0</Text>
        </View>
        <View style={[styles.settingRow, styles.settingRowBorder]}>
          <Text style={styles.settingLabel}>Account ID</Text>
          <Text style={[styles.settingValue, { fontSize: 11, fontFamily: 'monospace' }]}>{user?.id?.slice(0, 12)}...</Text>
        </View>
        <TouchableOpacity style={styles.settingRow} onPress={() => doAlert('Info', 'Terms of Service page will be available in production')}>
          <View style={styles.settingLeft}>
            <Ionicons name="document-text" size={20} color={COLORS.info} />
            <Text style={styles.settingLabel}>Terms of Service</Text>
          </View>
          <Ionicons name="open-outline" size={16} color={COLORS.textMuted} />
        </TouchableOpacity>
      </Card>

      {/* Danger Zone */}
      <Text style={[styles.sectionTitle, { color: COLORS.error }]}>Danger Zone</Text>
      <Card style={{ ...styles.settingsCard, borderColor: COLORS.error + '20' }}>
        <TouchableOpacity style={styles.dangerRow} onPress={handleDeleteAccount}>
          <Ionicons name="trash" size={20} color={COLORS.error} />
          <View style={{ flex: 1, marginLeft: SPACING.sm }}>
            <Text style={[styles.settingLabel, { color: COLORS.error }]}>Delete Account</Text>
            <Text style={styles.dangerSub}>Permanently delete your account and all data</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.error} />
        </TouchableOpacity>
      </Card>

      <View style={{ height: 60 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingHorizontal: SPACING.md, paddingTop: 50 },
  backBtn: { marginBottom: SPACING.sm },
  title: { fontSize: FONTS.sizes.xxl, fontWeight: '800', color: COLORS.textPrimary, marginBottom: SPACING.lg },
  sectionTitle: { fontSize: FONTS.sizes.md, fontWeight: '700', color: COLORS.textSecondary, marginBottom: SPACING.sm, marginTop: SPACING.md, textTransform: 'uppercase', letterSpacing: 1 },
  settingsCard: { padding: 0, overflow: 'hidden' },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.md, paddingVertical: 14 },
  settingRowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  settingLabel: { color: COLORS.textPrimary, fontSize: FONTS.sizes.md, fontWeight: '500' },
  settingValue: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm },
  pwSection: { paddingHorizontal: SPACING.md, paddingBottom: SPACING.md },
  dangerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.md, paddingVertical: 14 },
  dangerSub: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, marginTop: 2 },
});
