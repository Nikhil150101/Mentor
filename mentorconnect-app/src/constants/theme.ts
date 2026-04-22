export const COLORS = {
  // Brand
  primary: '#c4c0ff',
  primaryDark: '#938fcd',
  primaryLight: '#f7f2ff',
  secondary: '#41e4c0',
  secondaryDark: '#00b190',
  
  // Lumina Surface/Backgrounds
  bgDark: '#111116',           // surface-dim / background
  bgCard: '#1b1b20',           // surface-container-low (glass background)
  bgCardLight: '#1f1f24',      // surface-container
  bgInput: '#29292e',          // surface-container-high

  // Text
  textPrimary: '#e4e1e8',      // on-surface
  textSecondary: '#c7c4d8',    // on-surface-variant
  textMuted: '#918f9a',        // outline

  // Status
  success: '#41e4c0',
  error: '#ffb4ab',            // error token
  warning: '#FFB347',
  info: '#c4c0ff',

  // Others
  border: 'rgba(255, 255, 255, 0.05)', // ghost border
  overlay: 'rgba(17, 17, 22, 0.8)',
  star: '#FFD700',
  white: '#FFFFFF',
  black: '#000000',
  
  // Glow Effects
  ambientPrimary: 'rgba(196, 192, 255, 0.2)',
  ambientSecondary: 'rgba(65, 228, 192, 0.2)',
};

export const FONTS = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  bold: 'Inter_700Bold',
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    hero: 40,
  },
};

export const SPACING = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
};

export const SHADOWS = {
  sm: {
    shadowColor: COLORS.ambientPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  md: {
    shadowColor: COLORS.ambientPrimary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 6,
  },
  lg: {
    shadowColor: COLORS.ambientPrimary,
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.4,
    shadowRadius: 40,
    elevation: 10,
  },
  ambient: {
    shadowColor: COLORS.ambientPrimary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 60,
    elevation: 15,
  }
};

export const API_URL = __DEV__
  ? 'http://192.168.1.38:3000/api/v1'
  : 'https://api.mentorconnect.com/api/v1';

export const CATEGORIES = [
  { id: 'programming', name: 'Programming', icon: 'code-slash', color: '#6C63FF' },
  { id: 'office', name: 'MS Office', icon: 'document-text', color: '#00C9A7' },
  { id: 'os', name: 'OS & IT', icon: 'desktop', color: '#FF6B6B' },
  { id: 'design', name: 'Design', icon: 'color-palette', color: '#FFB347' },
  { id: 'database', name: 'Database', icon: 'server', color: '#63B3ED' },
  { id: 'networking', name: 'Networking', icon: 'globe', color: '#F093FB' },
  { id: 'data-science', name: 'Data Science', icon: 'analytics', color: '#4ECDC4' },
  { id: 'devops', name: 'DevOps', icon: 'git-branch', color: '#FF8A5C' },
];

export const DURATIONS = [
  { value: 15, label: '15 min', color: '#00C9A7' },
  { value: 30, label: '30 min', color: '#6C63FF' },
  { value: 60, label: '1 hour', color: '#FFB347' },
];
