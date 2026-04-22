import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Card } from '../../src/components/ui';
import { useAuthStore } from '../../src/store/authStore';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    import('react-native').then(({ Platform }) => {
      if (Platform.OS === 'web') {
        if (window.confirm('Are you sure you want to logout?')) {
          logout();
          router.replace('/(auth)/login');
        }
      } else {
        Alert.alert('Logout', 'Are you sure you want to logout?', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Logout', style: 'destructive', onPress: () => { logout(); router.replace('/(auth)/login'); } },
        ]);
      }
    });
  };

  const doAlert = (msg: string) => {
    import('react-native').then(({ Platform }) => {
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Coming Soon', msg);
    });
  };

  const menuItems = [
    { icon: 'person-outline', label: 'Edit Profile', onPress: () => router.push('/profile/edit' as any) },
    { icon: 'time-outline', label: 'Session History', onPress: () => router.push('/(tabs)/sessions') },
    { icon: 'settings-outline', label: 'Settings', onPress: () => router.push('/settings' as any) },
    { icon: 'card-outline', label: 'Payment Methods', onPress: () => doAlert('Payment methods portal is coming soon!') },
  ];

  return (
    <ScrollView style={styles.container}>
      {/* Profile Header */}
      <View style={styles.header}>
        <Avatar name={`${user?.firstName} ${user?.lastName}`} uri={user?.avatarUrl} size={80} />
        <Text style={styles.name}>{user?.firstName} {user?.lastName}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{user?.role}</Text>
        </View>
      </View>

      {/* Menu */}
      <View style={styles.menu}>
        {menuItems.map((item, idx) => (
          <TouchableOpacity key={idx} style={styles.menuItem} onPress={item.onPress} activeOpacity={0.7}>
            <Ionicons name={item.icon as any} size={22} color={COLORS.textSecondary} />
            <Text style={styles.menuLabel}>{item.label}</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={22} color={COLORS.error} />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

      <Text style={styles.version}>MentorConnect v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgDark, paddingTop: 50 },
  header: { alignItems: 'center', paddingVertical: SPACING.xl },
  name: { fontSize: FONTS.sizes.xl, fontWeight: '800', color: COLORS.textPrimary, marginTop: SPACING.md },
  email: { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary, marginTop: 2 },
  roleBadge: { backgroundColor: COLORS.primary + '20', paddingHorizontal: 16, paddingVertical: 4, borderRadius: RADIUS.full, marginTop: SPACING.sm },
  roleText: { color: COLORS.primary, fontWeight: '700', fontSize: FONTS.sizes.sm },
  menu: { marginHorizontal: SPACING.md, backgroundColor: COLORS.bgCard, borderRadius: RADIUS.lg, overflow: 'hidden' },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.md, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  menuLabel: { flex: 1, color: COLORS.textPrimary, fontSize: FONTS.sizes.md, marginLeft: SPACING.md, fontWeight: '500' },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginHorizontal: SPACING.md, marginTop: SPACING.xl, paddingVertical: 14,
    backgroundColor: COLORS.error + '15', borderRadius: RADIUS.md,
  },
  logoutText: { color: COLORS.error, fontWeight: '700', fontSize: FONTS.sizes.md },
  version: { textAlign: 'center', color: COLORS.textMuted, fontSize: FONTS.sizes.xs, marginVertical: SPACING.xl },
});
