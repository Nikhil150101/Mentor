import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { COLORS, FONTS } from '../../constants';

interface AvatarProps {
  uri?: string | null;
  name: string;
  size?: number;
  showOnline?: boolean;
  isOnline?: boolean;
}

export const Avatar: React.FC<AvatarProps> = ({ uri, name, size = 48, showOnline, isOnline }) => {
  const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <View style={{ width: size, height: size }}>
      {uri ? (
        <Image source={{ uri }} style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]} />
      ) : (
        <View style={[styles.placeholder, { width: size, height: size, borderRadius: size / 2 }]}>
          <Text style={[styles.initials, { fontSize: size * 0.35 }]}>{initials}</Text>
        </View>
      )}
      {showOnline && (
        <View style={[styles.badge, { backgroundColor: isOnline ? COLORS.success : COLORS.textMuted }]} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  image: { resizeMode: 'cover' },
  placeholder: { backgroundColor: COLORS.primaryDark, alignItems: 'center', justifyContent: 'center' },
  initials: { color: COLORS.white, fontWeight: '700' },
  badge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 14, height: 14, borderRadius: 7,
    borderWidth: 2, borderColor: COLORS.bgDark,
  },
});
