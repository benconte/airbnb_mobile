/**
 * Design tokens for the Airbnb mobile app.
 * Mirrors the web frontend's color language (airbnb-app/src/index.css).
 */

export const Colors = {
  // ─── Brand ─────────────────────────────────────────────────────────
  primary: '#FF385C',      // Airbnb coral — CTAs, active state, badges
  primaryDark: '#E31C5F',  // Pressed / hover variant
  primaryLight: '#FF5A5F', // Lighter tint

  // ─── Neutrals ──────────────────────────────────────────────────────
  background: '#FFFFFF',
  surface: '#F9F5F4',       // Card / list backgrounds (matches web bg)
  border: '#E5E7EB',
  divider: '#F3F4F6',

  // ─── Text ──────────────────────────────────────────────────────────
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  textInverse: '#FFFFFF',

  // ─── Semantic ──────────────────────────────────────────────────────
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',

  // ─── Tab / Icon ────────────────────────────────────────────────────
  tabIconDefault: '#9CA3AF',
  tabIconSelected: '#FF385C',

  // ─── Dark mode ─────────────────────────────────────────────────────
  dark: {
    background: '#0F172A',
    surface: '#1E293B',
    border: '#334155',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
  },

  // ─── Navigation theme maps (used by ThemeProvider) ─────────────────
  light: {
    text: '#111827',
    background: '#FFFFFF',
    tint: '#FF385C',
    icon: '#9CA3AF',
    tabIconDefault: '#9CA3AF',
    tabIconSelected: '#FF385C',
  },
  dark_nav: {
    text: '#F8FAFC',
    background: '#0F172A',
    tint: '#FF385C',
    icon: '#94A3B8',
    tabIconDefault: '#94A3B8',
    tabIconSelected: '#FF385C',
  },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
} as const;

export const Radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  '2xl': 28,
  full: 9999,
} as const;

export const FontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
} as const;

export const FontFamily = {
  sans: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const Shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
} as const;
