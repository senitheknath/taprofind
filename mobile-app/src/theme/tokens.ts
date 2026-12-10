export type ThemeMode = 'light' | 'dark';

export const aiColors = {
  gradientStartLight: '#a8abe8',
  gradientStartDark: '#9ca0e6',
  gradientMiddle: '#6e8ae6',
  gradientEnd: '#1b79eb',
  highlight: 'rgba(255, 255, 255, 0.3)',
  foreground: '#FFFFFF',
} as const;

export interface ColorPalette {
  // Taprofind brand scale (#00629B primary)
  brand50: string;
  brand100: string;
  brand200: string;
  brand300: string;
  brand400: string;
  brand500: string;
  brand600: string;
  brand700: string;
  brand900: string;

  // Branded ink & chart highlight
  ink: string;
  inkSoft: string;
  accentCyan: string;

  // Legacy aliases kept for unmigrated screens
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
  bgHeroDark: string;
  bgHeroDarkSoft: string;
  bgBrand: string;
  bgBrandSoft: string;

  // Actions & states
  actionPrimary: string;
  actionPrimarySoft: string;
  actionPrimaryTint: string;

  // Typography
  textPrimary: string;
  textBody: string;
  textSecondary: string;
  textMuted: string;
  textDisabled: string;
  textLink: string;
  textOnPrimary: string;
  textOnDark: string;
  textOnDarkMuted: string;
  textOnBrandMuted: string;

  // Borders & hairlines
  borderSubtle: string;
  borderStrong: string;
  borderAccent: string;

  // Semantic pastel pairs (bg / text)
  semanticSuccess: string;
  semanticSuccessBg: string;
  semanticWarning: string;
  semanticWarningBg: string;
  semanticDanger: string;
  semanticDangerBg: string;
  semanticDangerBorder: string;

  // Scrim, shadow & chart neutrals
  scrim: string;
  shadowColor: string;
  dotInactive: string;
  dotActiveDark: string;
  tabActiveBg: string;
  tabActiveIcon: string;
  tabInactive: string;
}

const brandScale = {
  brand50: '#F2F8FC',
  brand100: '#E3F0F8',
  brand200: '#C6E0F0',
  brand300: '#94C5E2',
  brand400: '#4F9FCF',
  brand500: '#1A7DB7',
  brand600: '#00629B',
  brand700: '#004F7E',
  brand900: '#00263D',
  ink: '#0C1B27',
  inkSoft: '#16293A',
  accentCyan: '#4DB8E8',
} as const;

/**
 * Taprofind Design System Color Tokens.
 * Flat, confident, high-contrast Apple-style surfaces re-colored with Taprofind Blue (#00629B)
 * and deep branded navy ink (#0C1B27). Solid colors only — no gradients or neon glow.
 */
export const colorTokens: Record<ThemeMode, ColorPalette> = {
  light: {
    ...brandScale,
    brandBlue: brandScale.brand600,
    brandBlueTint6: brandScale.brand50,
    brandBlueTint9: brandScale.brand100,
    brandBlueTint12: brandScale.brand200,
    black: brandScale.ink,
    white: '#FFFFFF',

    bgPage: '#F3F5F7',
    bgCanvas: '#F3F5F7',
    bgSurface: '#FFFFFF',
    bgInset: '#EEF1F4',
    bgField: '#EEF1F4',
    bgHover: '#E6EAEE',
    bgElevated: '#FFFFFF',
    bgHeroDark: brandScale.ink,
    bgHeroDarkSoft: brandScale.inkSoft,
    bgBrand: brandScale.brand600,
    bgBrandSoft: brandScale.brand500,

    actionPrimary: brandScale.brand600,
    actionPrimarySoft: brandScale.brand100,
    actionPrimaryTint: brandScale.brand200,

    textPrimary: '#0E1A24',
    textBody: '#25323E',
    textSecondary: '#25323E',
    textMuted: '#6E7B88',
    textDisabled: '#9BA6B1',
    textLink: brandScale.brand600,
    textOnPrimary: '#FFFFFF',
    textOnDark: '#F2F6F9',
    textOnDarkMuted: '#93A1AE',
    textOnBrandMuted: brandScale.brand200,

    borderSubtle: '#E6EAEE',
    borderStrong: '#D3DBE2',
    borderAccent: brandScale.brand200,

    semanticSuccess: '#1F7A3D',
    semanticSuccessBg: '#E4F6EA',
    semanticWarning: '#9A5B0A',
    semanticWarningBg: '#FDEFD9',
    semanticDanger: '#B42323',
    semanticDangerBg: '#FDE6E6',
    semanticDangerBorder: '#F5C2C2',

    scrim: 'rgba(12, 27, 39, 0.4)',
    shadowColor: brandScale.ink,
    dotInactive: '#D7DFE6',
    dotActiveDark: brandScale.ink,
    tabActiveBg: brandScale.ink,
    tabActiveIcon: '#FFFFFF',
    tabInactive: '#6E7B88',
  },
  dark: {
    ...brandScale,
    brandBlue: brandScale.brand600,
    brandBlueTint6: '#172735',
    brandBlueTint9: '#1B3347',
    brandBlueTint12: '#22405A',
    black: '#08121A',
    white: '#FFFFFF',

    bgPage: '#08121A',
    bgCanvas: '#08121A',
    bgSurface: '#111E29',
    bgInset: '#172735',
    bgField: '#172735',
    bgHover: '#1D3041',
    bgElevated: '#172735',
    bgHeroDark: '#1B3347',
    bgHeroDarkSoft: '#23415A',
    bgBrand: brandScale.brand600,
    bgBrandSoft: brandScale.brand500,

    actionPrimary: brandScale.brand600,
    actionPrimarySoft: '#1B3347',
    actionPrimaryTint: '#23415A',

    textPrimary: '#F2F6F9',
    textBody: '#DCE5EC',
    textSecondary: '#DCE5EC',
    textMuted: '#93A1AE',
    textDisabled: '#607180',
    textLink: brandScale.accentCyan,
    textOnPrimary: '#FFFFFF',
    textOnDark: '#F2F6F9',
    textOnDarkMuted: '#93A1AE',
    textOnBrandMuted: brandScale.brand200,

    borderSubtle: 'rgba(255, 255, 255, 0.08)',
    borderStrong: 'rgba(255, 255, 255, 0.16)',
    borderAccent: 'rgba(79, 159, 207, 0.36)',

    semanticSuccess: '#6CE094',
    semanticSuccessBg: 'rgba(31, 122, 61, 0.24)',
    semanticWarning: '#F5BA62',
    semanticWarningBg: 'rgba(154, 91, 10, 0.26)',
    semanticDanger: '#F87171',
    semanticDangerBg: 'rgba(180, 35, 35, 0.24)',
    semanticDangerBorder: 'rgba(248, 113, 113, 0.34)',

    scrim: 'rgba(8, 18, 26, 0.64)',
    shadowColor: '#000000',
    dotInactive: 'rgba(255, 255, 255, 0.16)',
    dotActiveDark: '#F2F6F9',
    tabActiveBg: '#F2F6F9',
    tabActiveIcon: '#08121A',
    tabInactive: '#93A1AE',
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
  tapMin: 44,
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 16,
  xl: 24,
  '2xl': 28,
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
  iconMd: 20,
  iconLg: 24,
  iconXl: 28,
  avatarSm: 36,
  avatarMd: 40,
  avatarLg: 52,
  iconBox: 40,
  iconBoxLg: 44,
  tabIconBox: 32,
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
  emergencyMinHeight: 84,
  inputMinHeight: 120,
  imagePreviewHeight: 200,
  chartHeight: 112,
  sidebarMaxWidth: 300,
  sheetHandleWidth: 36,
  sheetHandleHeight: 4,
  tabBarIconPillHeight: 32,
} as const;

export const fontFamilies = {
  headingBold: 'Lexend_600SemiBold',
  headingSemiBold: 'Lexend_600SemiBold',
  headingMedium: 'Lexend_500Medium',
  bodyRegular: 'Lexend_400Regular',
  bodyMedium: 'Lexend_500Medium',
  bodySemiBold: 'Lexend_600SemiBold',
  bodyBold: 'Lexend_600SemiBold',
  sinhalaRegular: 'NotoSansSinhala_400Regular',
  sinhalaMedium: 'NotoSansSinhala_500Medium',
  sinhalaSemiBold: 'NotoSansSinhala_600SemiBold',
  sinhalaBold: 'NotoSansSinhala_600SemiBold',
  tamilRegular: 'NotoSansTamil_400Regular',
  tamilMedium: 'NotoSansTamil_500Medium',
  tamilSemiBold: 'NotoSansTamil_600SemiBold',
  tamilBold: 'NotoSansTamil_600SemiBold',
} as const;

export const typography = {
  statNumber: {
    fontFamily: fontFamilies.headingMedium,
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: -1.0,
  },
  largeTitle: {
    fontFamily: fontFamilies.headingMedium,
    fontSize: 30,
    lineHeight: 38,
    letterSpacing: -0.6,
  },
  appTitle: {
    fontFamily: fontFamilies.headingMedium,
    fontSize: 22,
    lineHeight: 30,
    letterSpacing: -0.3,
  },
  screenTitle: {
    fontFamily: fontFamilies.headingMedium,
    fontSize: 18,
    lineHeight: 26,
    letterSpacing: -0.2,
  },
  sectionTitle: {
    fontFamily: fontFamilies.headingMedium,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: -0.1,
  },
  cardTitle: {
    fontFamily: fontFamilies.headingMedium,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: -0.1,
  },
  body: {
    fontFamily: fontFamilies.bodyRegular,
    fontSize: 15,
    lineHeight: 24,
  },
  bodyMedium: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 15,
    lineHeight: 24,
  },
  agency: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 13,
    lineHeight: 20,
  },
  caption: {
    fontFamily: fontFamilies.bodyRegular,
    fontSize: 12.5,
    lineHeight: 19,
  },
  footer: {
    fontFamily: fontFamilies.bodyRegular,
    fontSize: 12.5,
    lineHeight: 19,
  },
  meta: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 12,
    lineHeight: 18,
  },
  tabLabel: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 11,
    lineHeight: 16,
  },
  kpi: {
    fontFamily: fontFamilies.headingMedium,
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.4,
  },
  sinhalaHeading: {
    fontFamily: fontFamilies.sinhalaSemiBold,
    fontSize: 18,
    lineHeight: 31,
  },
  sinhalaBody: {
    fontFamily: fontFamilies.sinhalaRegular,
    fontSize: 15,
    lineHeight: 26,
  },
  tamilHeading: {
    fontFamily: fontFamilies.tamilSemiBold,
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
    shadowColor: '#0C1B27',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  floating: {
    shadowColor: '#0C1B27',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 6,
  },
} as const;

/** Welcome screen design tokens aligned with the Sri Lankan architectural blue palette. */
export const welcomeTokens = {
  primaryBlue: '#1A4B97',
  midBlue: '#153E87',
  deepBlue: '#103379',
  darkNavy: '#102951',
  white: '#FFFFFF',
  secondaryText: '#D7E5FA',
  pressHighlight: '#F1F5FB',
  surfaceCard: 'rgba(255, 255, 255, 0.96)',
  surfaceCardTint: '#EEF4FC',
  surfaceTagBg: '#EAF1FA',
  surfaceBorder: 'rgba(16, 41, 81, 0.1)',
  surfaceTextMuted: '#4A5F7D',
  dotInactive: 'rgba(255, 255, 255, 0.36)',
  selectedRing: '#5EB3FF',
  googleButtonBg: 'rgba(16, 41, 81, 0.28)',
  googleButtonPressed: 'rgba(16, 41, 81, 0.46)',
  googleButtonBorder: 'rgba(255, 255, 255, 0.85)',
  googleBlue: '#4285F4',
  googleGreen: '#34A853',
  googleYellow: '#FBBC05',
  googleRed: '#EA4335',
  homeSkyLight: '#EEF6FF',
  homeSkyDark: '#05233B',
  focusRing: 'rgba(215, 229, 250, 0.85)',
  logoBorder: 'rgba(255, 255, 255, 0.24)',
  logoShadow: '#0A1C3A',
  transparent: 'transparent',
  maxContentWidth: 440,
  maxButtonWidth: 420,
} as const;

export const welcomeMotionTokens = {
  background: { delay: 0, duration: 800, initialScale: 1.035 },
  logo: { delay: 200, duration: 700, initialScale: 0.92 },
  title: { delay: 450, duration: 600, translateY: 12 },
  description: { delay: 600, duration: 550, translateY: 10 },
  primaryAction: { delay: 800, duration: 500, translateY: 12 },
  secondaryAction: { delay: 920, duration: 480, translateY: 10 },
  press: { duration: 120, scale: 0.98, arrowShiftX: 4 },
} as const;

export const motion = {
  duration: {
    press: 120,
    fast: 180,
    normal: 260,
    slow: 340,
  },
  spring: {
    snappy: { duration: 260, dampingRatio: 0.88 },
    settle: { duration: 340, dampingRatio: 0.92 },
    sheet: { duration: 320, dampingRatio: 0.86 },
  },
  pressScale: 0.98,
  staggerMs: 36,
  enterOffsetY: 8,
} as const;
