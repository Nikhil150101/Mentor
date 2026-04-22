import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

interface NetworkErrorProps {
  message?: string;
  onRetry?: () => void;
  visible: boolean;
}

export default function NetworkError({ message = 'Connection lost', onRetry, visible }: NetworkErrorProps) {
  const slideAnim = useRef(new Animated.Value(-100)).current;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: visible ? 0 : -100,
      useNativeDriver: true,
      tension: 60,
      friction: 12,
    }).start();
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.container, { transform: [{ translateY: slideAnim }] }]}>
      <View style={styles.inner}>
        <View style={styles.iconWrap}>
          <Ionicons name="cloud-offline" size={18} color={COLORS.error} />
        </View>
        <View style={styles.info}>
          <Text style={styles.title}>{message}</Text>
          <Text style={styles.subtitle}>Check your internet connection</Text>
        </View>
        {onRetry && (
          <TouchableOpacity style={styles.retryBtn} onPress={onRetry} activeOpacity={0.7}>
            <Ionicons name="refresh" size={16} color="#fff" />
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        )}
      </View>
    </Animated.View>
  );
}

/**
 * Toast-style error notification
 */
export function ErrorToast({ message, onDismiss, type = 'error' }: {
  message: string;
  onDismiss?: () => void;
  type?: 'error' | 'warning' | 'success' | 'info';
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const colorMap = {
    error: COLORS.error, warning: COLORS.warning,
    success: COLORS.success, info: COLORS.info,
  };
  const iconMap = {
    error: 'alert-circle' as const, warning: 'warning' as const,
    success: 'checkmark-circle' as const, info: 'information-circle' as const,
  };

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    if (onDismiss) {
      const timer = setTimeout(() => {
        Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => onDismiss());
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <Animated.View style={[styles.toastContainer, { opacity: fadeAnim, borderLeftColor: colorMap[type] }]}>
      <Ionicons name={iconMap[type]} size={20} color={colorMap[type]} />
      <Text style={styles.toastText}>{message}</Text>
      {onDismiss && (
        <TouchableOpacity onPress={onDismiss}><Ionicons name="close" size={18} color={COLORS.textMuted} /></TouchableOpacity>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1000,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingHorizontal: SPACING.md,
  },
  inner: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.error + '15', borderRadius: RADIUS.md,
    padding: SPACING.sm, borderWidth: 1, borderColor: COLORS.error + '30',
  },
  iconWrap: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: COLORS.error + '20',
    alignItems: 'center', justifyContent: 'center',
  },
  info: { flex: 1, marginLeft: SPACING.sm },
  title: { color: COLORS.error, fontWeight: '700', fontSize: FONTS.sizes.sm },
  subtitle: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs },
  retryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.error, paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.sm,
  },
  retryText: { color: '#fff', fontWeight: '700', fontSize: FONTS.sizes.xs },
  // Toast
  toastContainer: {
    position: 'absolute', bottom: 100, left: SPACING.md, right: SPACING.md,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: COLORS.bgCard, borderRadius: RADIUS.md,
    padding: SPACING.md, borderLeftWidth: 4, zIndex: 999,
    ...({ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 8 }),
  },
  toastText: { flex: 1, color: COLORS.textPrimary, fontSize: FONTS.sizes.sm, fontWeight: '500' },
});
