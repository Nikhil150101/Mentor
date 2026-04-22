import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../constants';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: any;
}

export function Skeleton({ width = '100%', height = 20, borderRadius = RADIUS.sm, style }: SkeletonProps) {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: COLORS.bgCardLight,
          overflow: 'hidden',
          opacity: shimmerAnim.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: [0.3, 0.7, 0.3],
          }),
        },
        style,
      ]}
    />
  );
}

export function MentorCardSkeleton() {
  return (
    <View style={skStyles.card}>
      <View style={skStyles.row}>
        <Skeleton width={56} height={56} borderRadius={28} />
        <View style={{ flex: 1, marginLeft: SPACING.md }}>
          <Skeleton width="60%" height={16} style={{ marginBottom: 8 }} />
          <Skeleton width="40%" height={12} style={{ marginBottom: 6 }} />
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <Skeleton width={50} height={18} borderRadius={4} />
            <Skeleton width={40} height={18} borderRadius={4} />
            <Skeleton width={55} height={18} borderRadius={4} />
          </View>
        </View>
        <Skeleton width={40} height={24} />
      </View>
    </View>
  );
}

export function SessionCardSkeleton() {
  return (
    <View style={skStyles.card}>
      <View style={skStyles.row}>
        <Skeleton width={48} height={48} borderRadius={24} />
        <View style={{ flex: 1, marginLeft: SPACING.md }}>
          <Skeleton width="50%" height={14} style={{ marginBottom: 6 }} />
          <Skeleton width="30%" height={12} />
        </View>
        <Skeleton width={70} height={24} borderRadius={12} />
      </View>
    </View>
  );
}

export function HomeSkeleton() {
  return (
    <View style={skStyles.container}>
      <Skeleton width="50%" height={24} style={{ marginBottom: 8 }} />
      <Skeleton width="70%" height={14} style={{ marginBottom: SPACING.lg }} />
      <Skeleton width="100%" height={48} borderRadius={RADIUS.md} style={{ marginBottom: SPACING.lg }} />
      <Skeleton width="100%" height={100} borderRadius={RADIUS.lg} style={{ marginBottom: SPACING.lg }} />
      <Skeleton width="40%" height={18} style={{ marginBottom: SPACING.md }} />
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: SPACING.xl }}>
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} width={70} height={80} borderRadius={RADIUS.md} />
        ))}
      </View>
      {[1, 2, 3].map((i) => (
        <MentorCardSkeleton key={i} />
      ))}
    </View>
  );
}

const skStyles = StyleSheet.create({
  container: { flex: 1, padding: SPACING.md, paddingTop: 50 },
  card: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
});
