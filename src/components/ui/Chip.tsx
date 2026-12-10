import React from 'react';
import type { IconName } from '@/domain/types';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { Icon } from './Icon';

export type ChipTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger';

export interface ChipProps {
  label: string;
  selected?: boolean;
  variant?: 'filter' | 'soft' | 'popular';
  tone?: ChipTone;
  iconName?: IconName;
  dotTone?: 'primary' | 'neutral' | 'danger';
  count?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

export const Chip = React.memo(function Chip({
  label,
  selected = false,
  variant = 'filter',
  tone,
  iconName,
  dotTone,
  count,
  onPress,
  accessibilityLabel,
  testID,
}: ChipProps) {
  const theme = useTheme();

  const bg =
    tone === 'success'
      ? theme.colors.semanticSuccessBg
      : tone === 'warning'
        ? theme.colors.semanticWarningBg
        : tone === 'danger'
          ? theme.colors.semanticDangerBg
          : tone === 'brand'
            ? theme.colors.brand100
            : tone === 'neutral' || variant === 'popular'
              ? theme.colors.bgField
              : variant === 'soft'
                ? theme.colors.brand100
                : selected
                  ? theme.colors.actionPrimary
                  : theme.colors.bgSurface;

  const borderColor =
    !tone && variant === 'filter' && selected
      ? theme.colors.actionPrimary
      : theme.colors.borderSubtle;

  const textColor =
    tone === 'success'
      ? theme.colors.semanticSuccess
      : tone === 'warning'
        ? theme.colors.semanticWarning
        : tone === 'danger'
          ? theme.colors.semanticDanger
          : tone === 'brand' || variant === 'soft'
            ? theme.colors.textLink
            : tone === 'neutral' || variant === 'popular'
              ? theme.colors.textPrimary
              : selected
                ? theme.colors.textOnPrimary
                : theme.colors.textPrimary;

  const dotColor =
    dotTone === 'danger'
      ? theme.colors.semanticDanger
      : dotTone === 'primary'
        ? theme.colors.actionPrimary
        : theme.colors.textMuted;

  const inner = (
    <span
      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border px-4 py-2 text-[13.5px] leading-5 whitespace-nowrap"
      style={{
        backgroundColor: bg,
        borderColor,
        color: textColor,
        fontWeight: selected && !tone && variant === 'filter' ? 600 : 500,
      }}
    >
      {iconName ? (
        <span className="inline-flex shrink-0 items-center justify-center">
          <Icon name={iconName} size={theme.sizes.iconSm} color={textColor} />
        </span>
      ) : null}
      {dotTone ? (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: dotColor }}
        />
      ) : null}
      <span className="whitespace-nowrap">{label}</span>
      {typeof count === 'number' ? (
        <span
          className="shrink-0 rounded-full px-2 py-0.5 text-xs tabular-nums"
          style={{
            backgroundColor: selected ? theme.colors.bgHeroDarkSoft : theme.colors.bgField,
            color: selected ? theme.colors.textOnDark : theme.colors.textMuted,
          }}
        >
          {count}
        </span>
      ) : null}
    </span>
  );

  if (!onPress) {
    return (
      <span data-testid={testID} className="inline-flex shrink-0">
        {inner}
      </span>
    );
  }

  return (
    <button
      type="button"
      data-testid={testID}
      aria-label={accessibilityLabel ?? label}
      aria-pressed={selected}
      onClick={() => {
        haptics.selection();
        onPress();
      }}
      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center transition-transform duration-150 hover:brightness-[0.98] active:scale-[0.97]"
    >
      {inner}
    </button>
  );
});
