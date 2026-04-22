import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { COLORS, FONTS } from '../../src/constants';
import { useAuthStore } from '../../src/store/authStore';
import { useNotificationStore } from '../../src/store/notificationStore';
import { connectSocket, disconnectSocket } from '../../src/services/socketService';

export default function TabLayout() {
  const role = useAuthStore((s) => s.user?.role);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const isMentor = role === 'MENTOR';

  useEffect(() => {
    if (isAuthenticated) {
      connectSocket();
    }
    return () => { disconnectSocket(); };
  }, [isAuthenticated]);

  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: COLORS.primary,
      tabBarInactiveTintColor: COLORS.textMuted,
      tabBarStyle: {
        position: 'absolute',
        backgroundColor: 'rgba(27, 27, 32, 0.65)',
        borderTopWidth: 0,
        elevation: 0,
        height: 65,
        paddingBottom: 8,
        paddingTop: 6,
      },
      tabBarBackground: () => (
        <BlurView tint="dark" intensity={60} style={StyleSheet.absoluteFillObject} />
      ),
      tabBarLabelStyle: { fontSize: FONTS.sizes.xs, fontFamily: FONTS.medium },
    }}>
      {/* ── USER TABS ── */}
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
          href: isMentor ? null : '/(tabs)/home',
        }}
      />
      <Tabs.Screen
        name="interviews"
        options={{
          title: 'AI Prep',
          tabBarIcon: ({ color, size }) => <Ionicons name="bulb" size={size} color={color} />,
          href: isMentor ? null : '/(tabs)/interviews',
        }}
      />

      {/* ── MENTOR TABS ── */}
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size }) => <Ionicons name="stats-chart" size={size} color={color} />,
          href: isMentor ? '/(tabs)/dashboard' : null,
        }}
      />
      <Tabs.Screen
        name="requests"
        options={{
          title: 'Requests',
          tabBarIcon: ({ color, size }) => <Ionicons name="list" size={size} color={color} />,
          href: (isMentor ? '/(tabs)/requests' : null) as any,
        }}
      />
      <Tabs.Screen
        name="earnings"
        options={{
          title: 'Earnings',
          tabBarIcon: ({ color, size }) => <Ionicons name="wallet" size={size} color={color} />,
          href: (isMentor ? '/(tabs)/earnings' : null) as any,
        }}
      />

      {/* ── SHARED TABS ── */}
      <Tabs.Screen
        name="sessions"
        options={{
          title: 'Sessions',
          tabBarIcon: ({ color, size }) => <Ionicons name="videocam" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Messages',
          tabBarIcon: ({ color, size }) => <Ionicons name="chatbubbles" size={size} color={color} />,
          href: (isMentor ? null : '/(tabs)/messages') as any,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ color, size }) => (
            <View>
              <Ionicons name="notifications" size={size} color={color} />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Text>
                </View>
              )}
            </View>
          ),
          href: isMentor ? null : '/(tabs)/notifications',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
});
