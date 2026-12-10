import { useMemo } from 'react';
import { Platform, type TextStyle } from 'react-native';
import { usePreferencesStore } from '@/store/preferences';
import {
  border,
  colorTokens,
  elevation,
  fontFamilies,
  motion,
  radius,
  sizes,
  spacing,
  typography,
  type ColorPalette,
  type ThemeMode,
} from './tokens';

export type ThemeFontFamilies = { readonly [K in keyof typeof fontFamilies]: string };

export interface Theme {
  mode: ThemeMode;
  colors: ColorPalette;
  spacing: typeof spacing;
  radius: typeof radius;
  border: typeof border;
  sizes: typeof sizes;
  typography: Record<keyof typeof typography, TextStyle>;
  fontFamilies: ThemeFontFamilies;
  elevation: typeof elevation;
  motion: typeof motion;
}

function getPalette(mode: ThemeMode): ColorPalette {
  return mode === 'dark' ? colorTokens.dark : colorTokens.light;
}

/**
 * Unified locale-invariant font families.
 * - On web, uses a CSS fallback stack so Latin text always stays in Lexend while Sinhala
 *   and Tamil glyphs fall back cleanly to Noto Sans Sinhala / Tamil without changing metrics.
 * - On native (Android/iOS), keeps Lexend consistently while the OS handles per-glyph
 *   Sinhala/Tamil fallback so switching languages never alters fonts, padding, or spacing.
 */
const WEB_REGULAR = `${fontFamilies.bodyRegular}, ${fontFamilies.sinhalaRegular}, ${fontFamilies.tamilRegular}, sans-serif`;
const WEB_MEDIUM = `${fontFamilies.bodyMedium}, ${fontFamilies.sinhalaMedium}, ${fontFamilies.tamilMedium}, sans-serif`;
const WEB_SEMIBOLD = `${fontFamilies.headingSemiBold}, ${fontFamilies.sinhalaSemiBold}, ${fontFamilies.tamilSemiBold}, sans-serif`;
const WEB_SYSTEM_FALLBACK =
  'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans Sinhala", "Noto Sans Tamil", sans-serif';

function getUnifiedFontFamilies(fontsAvailable: boolean): ThemeFontFamilies {
  if (!fontsAvailable) {
    const fallback = Platform.OS === 'web' ? WEB_SYSTEM_FALLBACK : Platform.OS === 'ios' ? 'System' : 'sans-serif';
    return {
      headingBold: fallback,
      headingSemiBold: fallback,
      headingMedium: fallback,
      bodyRegular: fallback,
      bodyMedium: fallback,
      bodySemiBold: fallback,
      bodyBold: fallback,
      sinhalaRegular: fallback,
      sinhalaMedium: fallback,
      sinhalaSemiBold: fallback,
      sinhalaBold: fallback,
      tamilRegular: fallback,
      tamilMedium: fallback,
      tamilSemiBold: fallback,
      tamilBold: fallback,
    };
  }
  if (Platform.OS !== 'web') return fontFamilies;
  return {
    ...fontFamilies,
    headingBold: WEB_SEMIBOLD,
    headingSemiBold: WEB_SEMIBOLD,
    headingMedium: WEB_MEDIUM,
    bodyRegular: WEB_REGULAR,
    bodyMedium: WEB_MEDIUM,
    bodySemiBold: WEB_SEMIBOLD,
    bodyBold: WEB_SEMIBOLD,
  };
}

function mapTypographyFont(sourceFamily: string, active: ThemeFontFamilies): string {
  switch (sourceFamily) {
    case fontFamilies.headingBold:
    case fontFamilies.bodyBold:
      return active.headingBold;
    case fontFamilies.headingSemiBold:
    case fontFamilies.bodySemiBold:
      return active.headingSemiBold;
    case fontFamilies.headingMedium:
      return active.headingMedium;
    case fontFamilies.bodyMedium:
      return active.bodyMedium;
    case fontFamilies.bodyRegular:
      return active.bodyRegular;
    case fontFamilies.sinhalaRegular:
      return active.sinhalaRegular;
    case fontFamilies.sinhalaMedium:
      return active.sinhalaMedium;
    case fontFamilies.sinhalaSemiBold:
      return active.sinhalaSemiBold;
    case fontFamilies.sinhalaBold:
      return active.sinhalaBold;
    case fontFamilies.tamilRegular:
      return active.tamilRegular;
    case fontFamilies.tamilMedium:
      return active.tamilMedium;
    case fontFamilies.tamilSemiBold:
      return active.tamilSemiBold;
    case fontFamilies.tamilBold:
      return active.tamilBold;
    default:
      return sourceFamily;
  }
}

/**
 * Returns the Taprofind design system theme.
 * Keeps fonts, line heights, padding, and spacing 100% consistent across English,
 * Sinhala, and Tamil; scales typography only when the user adjusts Text Size.
 */
const TEXT_SCALES = [1, 1.08, 1.16, 1.24, 1.32] as const;

export function useTheme(modeOverride?: ThemeMode): Theme {
  const storedMode = usePreferencesStore((state) => state.themeMode);
  const textScaleIndex = usePreferencesStore((state) => state.textScaleIndex);
  const fontsAvailable = usePreferencesStore((state) => state.fontsAvailable);
  const mode = modeOverride ?? storedMode;
  const scale = TEXT_SCALES.at(textScaleIndex) ?? 1;

  return useMemo(() => {
    const activeFonts = getUnifiedFontFamilies(fontsAvailable);
    const needsTypographyMap = Platform.OS === 'web' || scale !== 1 || !fontsAvailable;
    const type = needsTypographyMap
      ? (Object.fromEntries(
          Object.entries(typography).map(([key, style]) => {
            const scaledSize = Math.round(style.fontSize * scale * 10) / 10;
            const scaledLineHeight = Math.round(style.lineHeight * scale);
            return [
              key,
              {
                ...style,
                fontSize: scaledSize,
                fontFamily: mapTypographyFont(style.fontFamily, activeFonts),
                lineHeight: scaledLineHeight,
              },
            ];
          }),
        ) as Record<keyof typeof typography, TextStyle>)
      : typography;

    return {
      mode,
      colors: getPalette(mode),
      spacing,
      radius,
      border,
      sizes,
      typography: type,
      fontFamilies: activeFonts,
      elevation,
      motion,
    };
  }, [mode, scale, fontsAvailable]);
}
