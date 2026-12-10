import React from 'react';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

export interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

export const SectionHeader = React.memo(function SectionHeader({
  title,
  actionLabel,
  onActionPress,
}: SectionHeaderProps) {
  const theme = useTheme();

  return (
    <div className="flex min-h-[44px] items-center justify-between gap-2">
      <h2
        className="flex-1"
        style={{ ...theme.typography.sectionTitle, color: theme.colors.textPrimary }}
      >
        {title}
      </h2>
      {actionLabel && onActionPress ? (
        <button
          type="button"
          onClick={() => {
            haptics.selection();
            onActionPress();
          }}
          aria-label={actionLabel}
          className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-end pl-2 text-[13px] font-semibold transition-opacity hover:opacity-75"
          style={{ color: theme.colors.textLink }}
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
});
