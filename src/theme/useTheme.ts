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

export interface Theme {
  mode: ThemeMode;
  colors: ColorPalette;
  spacing: typeof spacing;
  radius: typeof radius;
  border: typeof border;
  sizes: typeof sizes;
  typography: Record<keyof typeof typography, TextStyle>;
  fontFamilies: typeof fontFamilies;
  elevation: typeof elevation;
  motion: typeof motion;
}

function getPalette(mode: ThemeMode): ColorPalette {
  return mode === 'dark' ? colorTokens.dark : colorTokens.light;
}

/**
 * Returns the Taprofind design system theme.
 * Defaults to Light mode; adapts font families for Sinhala (Yaldevi) and Tamil (Noto Sans Tamil).
 */
export function useTheme(mode: ThemeMode = 'light'): Theme {
  const language = usePreferencesStore((state) => state.selectedLanguage);
  return useMemo(() => {
    const family =
      language === 'si'
        ? fontFamilies.sinhalaRegular
        : language === 'ta'
          ? fontFamilies.tamilRegular
          : null;
    const type = family
      ? (Object.fromEntries(
          Object.entries(typography).map(([key, style]) => [
            key,
            {
              ...style,
              fontFamily: family,
              lineHeight: Math.max(style.lineHeight, Math.ceil(style.fontSize * 1.71)),
            },
          ]),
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
      fontFamilies,
      elevation,
      motion,
    };
  }, [mode, language]);
}
