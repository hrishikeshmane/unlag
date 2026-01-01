export const colors = {
  dark: {
    background: '#0A0A0A',
    foreground: '#FAFAFA',
    accent: '#FF3D00',
    accentForeground: '#0A0A0A',
    muted: '#1A1A1A',
    mutedForeground: '#737373',
    border: '#262626',
    borderHover: '#404040',
    input: '#1A1A1A',
    card: '#0F0F0F',
    cardForeground: '#FAFAFA',
    // Activity colors
    activityLight: '#FFB800',
    activitySleep: '#6366F1',
    activityCaffeine: '#8B4513',
    activityMelatonin: '#9333EA',
  },
  light: {
    background: '#FAFAFA',
    foreground: '#0A0A0A',
    accent: '#FF3D00',
    accentForeground: '#FAFAFA',
    muted: '#F5F5F5',
    mutedForeground: '#737373',
    border: '#E5E5E5',
    borderHover: '#D4D4D4',
    input: '#F5F5F5',
    card: '#FFFFFF',
    cardForeground: '#0A0A0A',
    // Activity colors
    activityLight: '#F59E0B',
    activitySleep: '#4F46E5',
    activityCaffeine: '#92400E',
    activityMelatonin: '#7C3AED',
  },
} as const;

export type ThemeColors = typeof colors.dark;
