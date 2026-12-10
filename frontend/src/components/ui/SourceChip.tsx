import React, { useCallback } from 'react';
import { useStrings } from '@/content/useStrings';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { safeOpenUrl } from '@/utils/safeOpenUrl';
import { Icon } from './Icon';

export interface SourceChipProps {
  sourceDomain: string;
  sourceUrl?: string;
}

export const SourceChip = React.memo(function SourceChip({
  sourceDomain,
  sourceUrl,
}: SourceChipProps) {
  const theme = useTheme();
  const strings = useStrings();
  const label = `${strings.search.sourcePrefix} ${sourceDomain}`;

  const handlePress = useCallback(() => {
    if (sourceUrl) {
      haptics.selection();
      void safeOpenUrl(sourceUrl);
    }
  }, [sourceUrl]);

  const pill = (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
      style={{
        backgroundColor: theme.colors.bgInset,
        borderColor: theme.colors.borderSubtle,
        color: theme.colors.textLink,
      }}
    >
      <Icon name="Shield" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
      <span>{label}</span>
      {sourceUrl ? (
        <Icon name="ArrowUpRight" size={theme.sizes.iconXs} color={theme.colors.textMuted} />
      ) : null}
    </span>
  );

  if (!sourceUrl) {
    return (
      <span aria-label={label} className="inline-flex self-start">
        {pill}
      </span>
    );
  }

  return (
    <button
      type="button"
      role="link"
      aria-label={label}
      onClick={handlePress}
      className="inline-flex min-h-[44px] cursor-pointer items-center self-start transition-opacity hover:opacity-75"
    >
      {pill}
    </button>
  );
});
