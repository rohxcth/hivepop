/**
 * Hivepop design tokens
 * Logo colors: Navy #1C2DB4, Amber #F7941D, Yellow #FDD835
 * Base: White #FFFFFF
 */

export const colors = {
  // Brand
  primary: '#1C2DB4',       // Navy — buttons, headings, nav
  primaryLight: '#E8EAFB',  // Navy 8% — subtle backgrounds
  primaryMid: '#3D4EC4',    // Navy lighter — hover states

  accent: '#F7941D',        // Amber — Hive CTAs, countdown, live game
  accentLight: '#FEF3E2',   // Amber 10% — backgrounds

  pop: '#FDD835',           // Yellow — points, prizes, badges
  popLight: '#FFFDE7',      // Yellow 10% — backgrounds

  // Neutrals
  white: '#FFFFFF',
  background: '#FFFFFF',
  surface: '#F8F8F8',       // Card backgrounds
  border: '#E8E8E8',
  borderStrong: '#D0D0D0',

  // Text
  textPrimary: '#111111',
  textSecondary: '#666666',
  textDisabled: '#AAAAAA',
  textInverse: '#FFFFFF',

  // Semantic
  success: '#22C55E',
  successLight: '#DCFCE7',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',

  // Overlays
  overlay: 'rgba(17,17,17,0.5)',
  overlayLight: 'rgba(17,17,17,0.08)',
} as const;

export const typography = {
  // Font families — undefined uses platform system font (SF Pro on iOS, Roboto on Android).
  // Replace with 'Hellix-Regular' etc. once the commercial font is loaded via expo-font.
  fontFamily: {
    regular: 'Poppins_400Regular',
    medium: 'Poppins_500Medium',
    semiBold: 'Poppins_600SemiBold',
    bold: 'Poppins_700Bold',
  },
  // Font sizes (sp)
  size: {
    xs: 11,
    sm: 13,
    base: 15,
    md: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 28,
    '4xl': 32,
    '5xl': 40,
  },
  // Line heights
  lineHeight: {
    tight: 1.2,
    snug: 1.35,
    normal: 1.5,
    relaxed: 1.6,
  },
} as const;

export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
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

// Minimum tap target per WCAG / Apple HIG
export const minTapTarget = 44;
