import React, { type ReactNode } from 'react';
import { useTheme } from '@/theme/useTheme';

export const WEB_APP_MAX_WIDTH = 1080;

export function WebViewportShell({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <div
      className="min-h-screen w-full"
      style={{ backgroundColor: theme.colors.bgCanvas, color: theme.colors.textPrimary }}
    >
      {children}
    </div>
  );
}
