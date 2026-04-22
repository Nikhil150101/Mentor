import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import LiveKitView from '../../src/components/session/LiveKitView';
import { COLORS, FONTS, SPACING, RADIUS } from '../../src/constants';
import api from '../../src/services/api';

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [token, setToken] = useState('');
  const [url, setUrl] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isMock, setIsMock] = useState(false);
  const [startedAt, setStartedAt] = useState<string | undefined>();
  const [duration, setDuration] = useState<number | undefined>();

  useEffect(() => {
    const fetchToken = async () => {
      try {
        const res = await api.post(`/sessions/${id}/token`);
        setToken(res.data.token);
        setUrl(res.data.url);
        setSessionId(res.data.sessionId || id || '');
        setIsMock(res.data.isMock || false);
        setStartedAt(res.data.startedAt);
        setDuration(res.data.duration);
      } catch (e: any) {
        setError(e.response?.data?.message || 'Failed to connect to media server');
      } finally {
        setLoading(false);
      }
    };
    fetchToken();
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <View style={styles.loadingCircle}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
        <Text style={styles.loadingTitle}>Joining Session</Text>
        <Text style={styles.loadingText}>Connecting to secure room...</Text>
      </View>
    );
  }

  if (error || !token) {
    return (
      <View style={styles.center}>
        <View style={styles.errorCircle}>
          <Ionicons name="warning" size={40} color={COLORS.error} />
        </View>
        <Text style={styles.errorTitle}>Connection Error</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.replace('/(tabs)' as any)}>
          <Ionicons name="arrow-back" size={18} color="#fff" />
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LiveKitView token={token} url={url} sessionId={sessionId} isMock={isMock} startedAt={startedAt} duration={duration} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: {
    flex: 1,
    backgroundColor: COLORS.bgDark,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  loadingCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  loadingTitle: {
    color: COLORS.textPrimary,
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
  },
  loadingText: {
    color: COLORS.textMuted,
    marginTop: SPACING.sm,
    fontSize: FONTS.sizes.sm,
  },
  errorCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.error + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  errorTitle: {
    color: COLORS.textPrimary,
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
  },
  errorText: {
    color: COLORS.textMuted,
    fontSize: FONTS.sizes.sm,
    marginTop: SPACING.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
  backBtn: {
    marginTop: SPACING.xl,
    backgroundColor: COLORS.error,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  backBtnText: { color: '#fff', fontWeight: '700' },
});
