import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
}

export const Button: React.FC<ButtonProps> = ({
  title, onPress, variant = 'primary', size = 'md',
  loading, disabled, icon, style,
}) => {
  const sizeStyles = SIZE_MAP[size];

  if (variant === 'primary') {
    return (
      <TouchableOpacity onPress={onPress} disabled={disabled || loading} style={style} activeOpacity={0.8}>
        <LinearGradient
          colors={[COLORS.primary, COLORS.primaryDark]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={[styles.base, sizeStyles.container, disabled && styles.disabled]}
        >
          {loading ? <ActivityIndicator color="#fff" /> : (
            <>
              {icon}
              <Text style={[styles.text, sizeStyles.text, icon ? { marginLeft: 8 } : {}]}>{title}</Text>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.base, sizeStyles.container, VARIANT_STYLES[variant], disabled && styles.disabled, style]}
      activeOpacity={0.7}
    >
      {loading ? <ActivityIndicator color={variant === 'outline' ? COLORS.primary : '#fff'} /> : (
        <>
          {icon}
          <Text style={[styles.text, sizeStyles.text, VARIANT_TEXT[variant], icon ? { marginLeft: 8 } : {}]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const SIZE_MAP = {
  sm: { container: { paddingVertical: 8, paddingHorizontal: 16 } as ViewStyle, text: { fontSize: FONTS.sizes.sm } as TextStyle },
  md: { container: { paddingVertical: 14, paddingHorizontal: 24 } as ViewStyle, text: { fontSize: FONTS.sizes.md } as TextStyle },
  lg: { container: { paddingVertical: 18, paddingHorizontal: 32 } as ViewStyle, text: { fontSize: FONTS.sizes.lg } as TextStyle },
};

const VARIANT_STYLES: Record<string, ViewStyle> = {
  secondary: { backgroundColor: COLORS.secondary },
  outline: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: COLORS.primary },
  ghost: { backgroundColor: 'transparent' },
};

const VARIANT_TEXT: Record<string, TextStyle> = {
  secondary: { color: COLORS.white },
  outline: { color: COLORS.primary },
  ghost: { color: COLORS.primary },
};

const styles = StyleSheet.create({
  base: {
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { color: COLORS.white, fontWeight: '700', textAlign: 'center' },
  disabled: { opacity: 0.5 },
});
