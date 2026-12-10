import React from 'react';
import type { IconName } from '@/domain/types';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { Icon } from './Icon';

export interface ListRowProps {
  iconName: IconName;
  title: string;
  subtitle?: string;
  rightLabel?: string;
  iconTone?: 'neutral' | 'soft' | 'solid';
  trailingIcon?: 'ChevronRight' | 'ArrowUpRight' | 'none';
  onPress: () => void;
  showDivider?: boolean;
  accessibilityLabel?: string;
}

export const ListRow = React.memo(function ListRow({
  iconName,
  title,
  subtitle,
  rightLabel,
  iconTone = 'neutral',
  trailingIcon = 'ChevronRight',
  onPress,
  showDivider = false,
  accessibilityLabel,
}: ListRowProps) {
  const theme = useTheme();
  const computedA11yLabel = accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title);
  const isSolid = iconTone === 'solid';
  const isSoft = iconTone === 'soft';

  const iconBoxBg = isSolid
    ? theme.colors.actionPrimary
    : isSoft
      ? theme.colors.actionPrimarySoft
      : theme.colors.bgField;

  const iconColor = isSolid
    ? theme.colors.textOnPrimary
    : isSoft
      ? theme.colors.actionPrimary
      : theme.colors.textPrimary;

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          haptics.selection();
          onPress();
        }}
        aria-label={computedA11yLabel}
        className="flex min-h-[56px] w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
      >
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]"
          style={{ backgroundColor: iconBoxBg }}
        >
          <Icon name={iconName} size={theme.sizes.iconMd} color={iconColor} />
        </div>
        <div className="min-w-0 flex-1">
          <p
            className="text-[15px] font-medium leading-6"
            style={{ color: theme.colors.textPrimary }}
          >
            {title}
          </p>
          {subtitle ? (
            <p className="text-[12.5px] leading-5" style={{ color: theme.colors.textMuted }}>
              {subtitle}
            </p>
          ) : null}
        </div>
        {rightLabel ? (
          <span
            className="shrink-0 text-[12.5px] tabular-nums"
            style={{ color: theme.colors.textMuted }}
          >
            {rightLabel}
          </span>
        ) : null}
        {trailingIcon !== 'none' ? (
          <Icon name={trailingIcon} size={theme.sizes.iconSm} color={theme.colors.textMuted} />
        ) : null}
      </button>
      {showDivider ? (
        <div
          className="ml-[68px] h-px"
          style={{ backgroundColor: theme.colors.borderSubtle }}
        />
      ) : null}
    </div>
  );
});
