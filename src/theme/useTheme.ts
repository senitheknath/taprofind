import { useMemo, type CSSProperties } from 'react';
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
  typography: Record<keyof typeof typography, CSSProperties>;
  fontFamilies: ThemeFontFamilies;
  elevation: typeof elevation;
  motion: typeof motion;
}

function getPalette(mode: ThemeMode): ColorPalette {
  return mode === 'dark' ? colorTokens.dark : colorTokens.light;
}

const WEB_FONT_STACK =
  '"Lexend", "Noto Sans Sinhala", "Noto Sans Tamil", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const WEB_SYSTEM_FALLBACK =
  'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans Sinhala", "Noto Sans Tamil", sans-serif';

function getUnifiedFontFamilies(fontsAvailable: boolean): ThemeFontFamilies {
  const family = fontsAvailable ? WEB_FONT_STACK : WEB_SYSTEM_FALLBACK;
  return {
    headingBold: family,
    headingSemiBold: family,
    headingMedium: family,
    bodyRegular: family,
    bodyMedium: family,
    bodySemiBold: family,
    bodyBold: family,
    sinhalaRegular: family,
    sinhalaMedium: family,
    sinhalaSemiBold: family,
    sinhalaBold: family,
    tamilRegular: family,
    tamilMedium: family,
    tamilSemiBold: family,
    tamilBold: family,
  };
}

function getFontWeight(sourceFamily: string): number {
  if (sourceFamily.includes('SemiBold') || sourceFamily.includes('Bold')) return 600;
  if (sourceFamily.includes('Medium')) return 500;
  return 400;
}

const TEXT_SCALES = [1, 1.08, 1.16, 1.24, 1.32] as const;

export function useTheme(modeOverride?: ThemeMode): Theme {
  const storedMode = usePreferencesStore((state) => state.themeMode);
  const textScaleIndex = usePreferencesStore((state) => state.textScaleIndex);
  const fontsAvailable = usePreferencesStore((state) => state.fontsAvailable);
  const mode = modeOverride ?? storedMode;
  const scale = TEXT_SCALES.at(textScaleIndex) ?? 1;

  return useMemo(() => {
    const activeFonts = getUnifiedFontFamilies(fontsAvailable);
    const type = Object.fromEntries(
      Object.entries(typography).map(([key, style]) => {
        const scaledSize = Math.round(style.fontSize * scale * 10) / 10;
        const scaledLineHeight = Math.round(style.lineHeight * scale);
        return [
          key,
          {
            fontFamily: activeFonts.bodyRegular,
            fontWeight: getFontWeight(style.fontFamily),
            fontSize: `${scaledSize}px`,
            lineHeight: `${scaledLineHeight}px`,
            letterSpacing:
              'letterSpacing' in style && style.letterSpacing
                ? `${style.letterSpacing}px`
                : undefined,
          } satisfies CSSProperties,
        ];
      }),
    ) as Record<keyof typeof typography, CSSProperties>;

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
