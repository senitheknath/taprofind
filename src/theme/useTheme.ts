import { useMemo } from 'react';
import type { TextStyle } from 'react-native';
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

function getActiveFontFamilies(language: 'en' | 'si' | 'ta'): ThemeFontFamilies {
  if (language === 'si') {
    return {
      ...fontFamilies,
      headingBold: fontFamilies.sinhalaBold,
      headingSemiBold: fontFamilies.sinhalaSemiBold,
      headingMedium: fontFamilies.sinhalaMedium,
      bodyRegular: fontFamilies.sinhalaRegular,
      bodyMedium: fontFamilies.sinhalaMedium,
      bodySemiBold: fontFamilies.sinhalaSemiBold,
      bodyBold: fontFamilies.sinhalaBold,
    };
  }
  if (language === 'ta') {
    return {
      ...fontFamilies,
      headingBold: fontFamilies.tamilBold,
      headingSemiBold: fontFamilies.tamilSemiBold,
      headingMedium: fontFamilies.tamilMedium,
      bodyRegular: fontFamilies.tamilRegular,
      bodyMedium: fontFamilies.tamilMedium,
      bodySemiBold: fontFamilies.tamilSemiBold,
      bodyBold: fontFamilies.tamilBold,
    };
  }
  return fontFamilies;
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
    default:
      return sourceFamily;
  }
}

/**
 * Returns the Taprofind design system theme.
 * Respects persisted light/dark preference and adapts font families + line heights
 * for Sinhala (Noto Sans Sinhala) and Tamil (Noto Sans Tamil).
 */
const TEXT_SCALES = [1, 1.08, 1.16, 1.24, 1.32] as const;

export function useTheme(modeOverride?: ThemeMode): Theme {
  const language = usePreferencesStore((state) => state.selectedLanguage);
  const storedMode = usePreferencesStore((state) => state.themeMode);
  const textScaleIndex = usePreferencesStore((state) => state.textScaleIndex);
  const mode = modeOverride ?? storedMode;
  const scale = TEXT_SCALES.at(textScaleIndex) ?? 1;

  return useMemo(() => {
    const activeFonts = getActiveFontFamilies(language);
    const isIndic = language === 'si' || language === 'ta';
    const type =
      isIndic || scale !== 1
        ? (Object.fromEntries(
            Object.entries(typography).map(([key, style]) => {
              const scaledSize = Math.round(style.fontSize * scale * 10) / 10;
              const baseLineHeight = Math.round(style.lineHeight * scale);
              return [
                key,
                {
                  ...style,
                  fontSize: scaledSize,
                  fontFamily: isIndic ? mapTypographyFont(style.fontFamily, activeFonts) : style.fontFamily,
                  lineHeight: isIndic
                    ? Math.max(baseLineHeight, Math.ceil(scaledSize * 1.7))
                    : baseLineHeight,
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
  }, [mode, language, scale]);
}
