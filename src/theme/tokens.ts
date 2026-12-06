export type ThemeMode = 'light' | 'dark';

export interface ColorPalette {
  // Core brand & neutrals
  brandBlue: string;
  brandBlueTint6: string;
  brandBlueTint9: string;
  brandBlueTint12: string;
  black: string;
  white: string;

  // Surfaces
  bgPage: string;
  bgCanvas: string;
  bgSurface: string;
  bgInset: string;
  bgField: string;
  bgHover: string;
  bgElevated: string;

  // Actions & states
  actionPrimary: string;
  actionPrimarySoft: string;
  actionPrimaryTint: string;

  // Typography
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textDisabled: string;
  textLink: string;
  textOnPrimary: string;

  // Borders & dividers (hairline black opacity)
  borderSubtle: string;
  borderStrong: string;
  borderAccent: string;

  // Error / destructive only (standard red)
  semanticDanger: string;
  semanticDangerBg: string;
  semanticDangerBorder: string;

  // Scrim & elevation
  scrim: string;
  shadowColor: string;
  dotInactive: string;
}

/**
 * Taprofind Color Tokens.
 * Strictly constrained to:
 * - Taprofind blue (#00629B) + 6-12% tints
 * - Black (#000000) + reduced-opacity blacks
 * - White (#FFFFFF)
 * - Standard Red (#DC2626) solely for errors / destructive / critical states
 */
export const colorTokens: Record<ThemeMode, ColorPalette> = {
  light: {
    brandBlue: '#00629B',
    brandBlueTint6: 'rgba(0, 98, 155, 0.06)',
    brandBlueTint9: 'rgba(0, 98, 155, 0.09)',
    brandBlueTint12: 'rgba(0, 98, 155, 0.12)',
    black: '#000000',
    white: '#FFFFFF',

    bgPage: '#FFFFFF',
    bgCanvas: '#FFFFFF',
    bgSurface: '#FFFFFF',
    bgInset: 'rgba(0, 0, 0, 0.03)',
    bgField: 'rgba(0, 0, 0, 0.04)',
    bgHover: 'rgba(0, 0, 0, 0.06)',
    bgElevated: '#FFFFFF',

    actionPrimary: '#00629B',
    actionPrimarySoft: 'rgba(0, 98, 155, 0.09)',
    actionPrimaryTint: 'rgba(0, 98, 155, 0.12)',

    textPrimary: '#000000',
    textSecondary: 'rgba(0, 0, 0, 0.72)',
    textMuted: 'rgba(0, 0, 0, 0.58)',
    textDisabled: 'rgba(0, 0, 0, 0.36)',
    textLink: '#00629B',
    textOnPrimary: '#FFFFFF',

    borderSubtle: 'rgba(0, 0, 0, 0.09)',
    borderStrong: 'rgba(0, 0, 0, 0.18)',
    borderAccent: 'rgba(0, 98, 155, 0.28)',

    semanticDanger: '#DC2626',
    semanticDangerBg: 'rgba(220, 38, 38, 0.08)',
    semanticDangerBorder: 'rgba(220, 38, 38, 0.24)',

    scrim: 'rgba(0, 0, 0, 0.38)',
    shadowColor: '#000000',
    dotInactive: 'rgba(0, 0, 0, 0.18)',
  },
  dark: {
    brandBlue: '#00629B',
    brandBlueTint6: 'rgba(0, 98, 155, 0.08)',
    brandBlueTint9: 'rgba(0, 98, 155, 0.10)',
    brandBlueTint12: 'rgba(0, 98, 155, 0.12)',
    black: '#000000',
    white: '#FFFFFF',

    bgPage: '#000000',
    bgCanvas: '#000000',
    bgSurface: 'rgba(255, 255, 255, 0.05)',
    bgInset: 'rgba(255, 255, 255, 0.04)',
    bgField: 'rgba(255, 255, 255, 0.07)',
    bgHover: 'rgba(255, 255, 255, 0.10)',
    bgElevated: '#000000',

    actionPrimary: '#00629B',
    actionPrimarySoft: 'rgba(255, 255, 255, 0.10)',
    actionPrimaryTint: 'rgba(255, 255, 255, 0.14)',

    // Dark mode rule: white text; never blue text on black.
    textPrimary: '#FFFFFF',
    textSecondary: 'rgba(255, 255, 255, 0.78)',
    textMuted: 'rgba(255, 255, 255, 0.62)',
    textDisabled: 'rgba(255, 255, 255, 0.38)',
    textLink: '#FFFFFF',
    textOnPrimary: '#FFFFFF',

    borderSubtle: 'rgba(255, 255, 255, 0.14)',
    borderStrong: 'rgba(255, 255, 255, 0.26)',
    borderAccent: 'rgba(255, 255, 255, 0.32)',

    semanticDanger: '#EF4444',
    semanticDangerBg: 'rgba(239, 68, 68, 0.14)',
    semanticDangerBorder: 'rgba(239, 68, 68, 0.34)',

    scrim: 'rgba(0, 0, 0, 0.65)',
    shadowColor: '#000000',
    dotInactive: 'rgba(255, 255, 255, 0.28)',
  },
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  tapMin: 48,
} as const;

export const radius = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  pill: 9999,
} as const;

export const border = {
  hairline: 1,
  focus: 1.5,
  indicator: 2,
} as const;

export const sizes = {
  iconXs: 14,
  iconSm: 16,
  iconMd: 18,
  iconLg: 20,
  iconXl: 24,
  avatarSm: 36,
  avatarMd: 40,
  avatarLg: 56,
  iconBox: 36,
  iconBoxLg: 44,
  logoSm: 44,
  logoLg: 72,
  pixelCell: 4,
  dotSm: 6,
  dotMd: 8,
  dotActiveWidth: 20,
  confidenceBarWidth: 4,
  confidenceBarHeight: 10,
  stepCircle: 28,
  trackWidth: 1,
  tileMinHeight: 96,
  emergencyMinHeight: 92,
  inputMinHeight: 120,
  imagePreviewHeight: 200,
  chartHeight: 140,
  sidebarMaxWidth: 300,
  sheetHandleWidth: 36,
  sheetHandleHeight: 4,
  tabBarIconPillHeight: 32,
} as const;

export const fontFamilies = {
  headingBold: 'Poppins_700Bold',
  headingSemiBold: 'Poppins_600SemiBold',
  headingMedium: 'Poppins_500Medium',
  bodyRegular: 'Poppins_400Regular',
  bodyMedium: 'Poppins_500Medium',
  bodySemiBold: 'Poppins_600SemiBold',
  bodyBold: 'Poppins_700Bold',
  sinhalaRegular: 'Yaldevi_400Regular',
  sinhalaSemiBold: 'Yaldevi_600SemiBold',
  sinhalaBold: 'Yaldevi_700Bold',
  tamilRegular: 'NotoSansTamil_400Regular',
  tamilSemiBold: 'NotoSansTamil_600SemiBold',
  tamilBold: 'NotoSansTamil_700Bold',
} as const;

export const typography = {
  largeTitle: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 28,
    lineHeight: 35,
    letterSpacing: -0.5,
  },
  appTitle: {
    fontFamily: fontFamilies.headingSemiBold,
    fontSize: 22,
    lineHeight: 30,
    letterSpacing: -0.3,
  },
  screenTitle: {
    fontFamily: fontFamilies.headingSemiBold,
    fontSize: 18,
    lineHeight: 26,
    letterSpacing: -0.2,
  },
  sectionTitle: {
    fontFamily: fontFamilies.headingSemiBold,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.1,
  },
  cardTitle: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 14,
    lineHeight: 21,
  },
  body: {
    fontFamily: fontFamilies.bodyRegular,
    fontSize: 14,
    lineHeight: 22,
  },
  bodyMedium: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 14,
    lineHeight: 22,
  },
  agency: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 13,
    lineHeight: 19,
  },
  footer: {
    fontFamily: fontFamilies.bodyRegular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  meta: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 11.5,
    lineHeight: 16,
  },
  kpi: {
    fontFamily: fontFamilies.headingSemiBold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  sinhalaHeading: {
    fontFamily: fontFamilies.sinhalaBold,
    fontSize: 18,
    lineHeight: 31,
  },
  sinhalaBody: {
    fontFamily: fontFamilies.sinhalaRegular,
    fontSize: 15,
    lineHeight: 26,
  },
  tamilHeading: {
    fontFamily: fontFamilies.tamilBold,
    fontSize: 17,
    lineHeight: 29,
  },
  tamilBody: {
    fontFamily: fontFamilies.tamilRegular,
    fontSize: 15,
    lineHeight: 26,
  },
} as const;

export const elevation = {
  none: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  floating: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
} as const;

export const motion = {
  duration: {
    press: 120,
    fast: 160,
    normal: 240,
    slow: 320,
  },
  spring: {
    snappy: { duration: 280, dampingRatio: 0.85 },
    settle: { duration: 360, dampingRatio: 1 },
    sheet: { duration: 320, dampingRatio: 0.82 },
  },
  pressScale: 0.97,
} as const;
