import React, { useEffect, useMemo, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View, type ScaledSize } from 'react-native';
import { useTheme, type Theme } from '@/theme/useTheme';

export const WEB_APP_MAX_WIDTH = 460;
export const WEB_APP_MAX_HEIGHT = 900;
export const WEB_DESKTOP_BREAKPOINT = 520;
export const WEB_TALL_VIEWPORT_BREAKPOINT = 960;
const WEB_TALL_MIN_WIDTH = 600;
const WEB_TALL_VERTICAL_PADDING = 40;

export interface WebViewportShellProps {
  children: ReactNode;
}

function getWebViewportMetrics(windowSize: ScaledSize) {
  const isDesktop = windowSize.width > WEB_DESKTOP_BREAKPOINT;
  const isTallFramed =
    isDesktop &&
    windowSize.width >= WEB_TALL_MIN_WIDTH &&
    windowSize.height >= WEB_TALL_VIEWPORT_BREAKPOINT;

  return { isDesktop, isTallFramed };
}

/**
 * Web-only responsive viewport container.
 * - Mobile web viewports (width <= 520px): renders full-bleed with zero outer chrome.
 * - Desktop/computer viewports (width > 520px): centers the app in a portrait mobile-aspect
 *   column (max 460px wide, and capped to 900px tall on tall monitors) so full-bleed
 *   artwork, headers, onboarding screens, and tab layouts preserve their intended proportions.
 */
export function WebViewportShell({ children }: WebViewportShellProps) {
  const windowSize = useWindowDimensions();
  const theme = useTheme();
  const { isDesktop, isTallFramed } = getWebViewportMetrics(windowSize);
  const styles = useMemo(() => createStyles(theme), [theme]);

  const outerBg =
    isDesktop && theme.mode === 'dark'
      ? theme.colors.shadowColor
      : isDesktop
        ? theme.colors.bgHover
        : theme.colors.bgCanvas;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (document.documentElement) {
      document.documentElement.style.backgroundColor = outerBg;
    }
    if (document.body) {
      document.body.style.backgroundColor = outerBg;
    }
  }, [outerBg]);

  if (!isDesktop) {
    return (
      <View testID="web-viewport-mobile" style={styles.mobileRoot}>
        {children}
      </View>
    );
  }

  return (
    <View
      testID="web-viewport-backdrop"
      style={[styles.desktopBackdrop, isTallFramed && styles.desktopBackdropTall]}
    >
      <View
        testID="web-viewport-frame"
        style={[styles.desktopFrame, isTallFramed && styles.desktopFrameTall]}
      >
        {children}
      </View>
    </View>
  );
}

/**
 * Returns viewport dimensions constrained to the active WebViewportShell frame on desktop
 * browsers so aspect-ratio calculations (e.g. HomeSkylineHeader, onboarding layout) match
 * the rendered app width rather than the full desktop monitor width.
 */
export function useViewportDimensions(): ScaledSize {
  const windowSize = useWindowDimensions();

  return useMemo(() => {
    const { isDesktop, isTallFramed } = getWebViewportMetrics(windowSize);
    if (!isDesktop) {
      return windowSize;
    }
    const width = Math.min(windowSize.width, WEB_APP_MAX_WIDTH);
    const height = isTallFramed
      ? Math.min(windowSize.height - WEB_TALL_VERTICAL_PADDING, WEB_APP_MAX_HEIGHT)
      : windowSize.height;

    return {
      ...windowSize,
      width,
      height,
    };
  }, [windowSize]);
}

function createStyles(theme: Theme) {
  const backdropBg = theme.mode === 'dark' ? theme.colors.shadowColor : theme.colors.bgHover;

  const styles = StyleSheet.create({
    mobileRoot: {
      flex: 1,
      width: '100%',
      height: '100%',
      backgroundColor: theme.colors.bgCanvas,
    },
    desktopBackdrop: {
      flex: 1,
      width: '100%',
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: backdropBg,
    },
    desktopBackdropTall: {
      paddingVertical: theme.spacing.xl,
    },
    desktopFrame: {
      flex: 1,
      width: '100%',
      maxWidth: WEB_APP_MAX_WIDTH,
      height: '100%',
      backgroundColor: theme.colors.bgCanvas,
      overflow: 'hidden',
      borderLeftWidth: theme.border.hairline,
      borderRightWidth: theme.border.hairline,
      borderColor: theme.colors.borderStrong,
      ...theme.elevation.floating,
    },
    desktopFrameTall: {
      maxHeight: WEB_APP_MAX_HEIGHT,
      borderRadius: theme.radius['2xl'],
      borderWidth: theme.border.hairline,
    },
  });
  return styles;
}
