import React, { type ReactNode } from 'react';
import { useWindowDimensions, type ScaledSize } from 'react-native';

export const WEB_APP_MAX_WIDTH = 460;
export const WEB_APP_MAX_HEIGHT = 900;
export const WEB_DESKTOP_BREAKPOINT = 520;
export const WEB_TALL_VIEWPORT_BREAKPOINT = 960;

export interface WebViewportShellProps {
  children: ReactNode;
}

/**
 * Native (Android/iOS) pass-through shell.
 * Keeps mobile layout, view hierarchy, and behavior completely unchanged.
 */
export function WebViewportShell({ children }: WebViewportShellProps) {
  return <>{children}</>;
}

/**
 * On Android/iOS, returns native window dimensions directly.
 * On Web desktop, WebViewportShell.web.tsx clamps dimensions to the framed app viewport.
 */
export function useViewportDimensions(): ScaledSize {
  return useWindowDimensions();
}
