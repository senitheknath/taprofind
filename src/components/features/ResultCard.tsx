import React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { SourceChip } from '@/components/ui/SourceChip';
import { formatString } from '@/content/format';
import { useStrings } from '@/content/useStrings';
import type { ServiceItem } from '@/domain/types';
import { isIsoDateString } from '@/domain/verification';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

export interface ResultCardProps {
  item: ServiceItem;
  onPress?: (item: ServiceItem) => void;
  highlighted?: boolean;
}

export const ResultCard = React.memo(function ResultCard({
  item,
  onPress,
  highlighted = false,
}: ResultCardProps) {
  const theme = useTheme();
  const strings = useStrings();
  const verifiedLabel = item.verifiedDate
    ? isIsoDateString(item.verifiedDate)
      ? formatString(strings.guide.verifiedDateLabel, { date: item.verifiedDate })
      : item.verifiedDate
    : undefined;

  return (
    <Card
      className="flex flex-col gap-2 transition-transform duration-150 hover:shadow-sm"
      style={
        highlighted
          ? { borderWidth: 2, borderStyle: 'solid', borderColor: theme.colors.actionPrimary }
          : undefined
      }
    >
      <button
        type="button"
        onClick={() => {
          if (!onPress) return;
          haptics.selection();
          onPress(item);
        }}
        aria-label={`${item.type.toUpperCase()}: ${item.title}, ${item.agency}`}
        className="flex min-h-[44px] w-full cursor-pointer flex-col gap-1 text-left"
      >
        <div className="mb-0.5 flex w-full items-center justify-between gap-2">
          <Badge type={item.type} />
          <div className="flex items-center gap-1">
            {verifiedLabel ? (
              <span
                className="text-xs font-medium tabular-nums"
                style={{ color: theme.colors.textMuted }}
              >
                {verifiedLabel}
              </span>
            ) : null}
            <Icon name="ChevronRight" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
          </div>
        </div>

        <h3
          className="text-base font-semibold leading-6"
          style={{ color: theme.colors.textPrimary }}
        >
          {item.title}
        </h3>
        {item.agency ? (
          <p className="text-[13px] font-medium" style={{ color: theme.colors.textLink }}>
            {item.agency}
          </p>
        ) : null}
        {item.description ? (
          <p
            className="line-clamp-3 text-[13px] leading-5"
            style={{ color: theme.colors.textSecondary }}
          >
            {item.description}
          </p>
        ) : null}
      </button>

      <div
        className="border-t pt-2"
        style={{ borderColor: theme.colors.borderSubtle }}
      >
        <SourceChip sourceDomain={item.sourceDomain} sourceUrl={item.sourceUrl} />
      </div>
    </Card>
  );
});
