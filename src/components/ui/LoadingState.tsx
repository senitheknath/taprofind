import React from 'react';
import { useStrings } from '@/content/useStrings';
import { useTheme } from '@/theme/useTheme';

export function LoadingState({ label }: { label?: string }) {
  const theme = useTheme();
  const strings = useStrings();
  const message = label ?? strings.common.loading;
  return (
    <div
      role="progressbar"
      aria-label={message}
      className="flex items-center gap-2.5"
    >
      <span
        className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        style={{ color: theme.colors.actionPrimary }}
      />
      <span style={{ ...theme.typography.body, color: theme.colors.textSecondary }}>
        {message}
      </span>
    </div>
  );
}
