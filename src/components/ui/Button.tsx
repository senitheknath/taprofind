import React from 'react';
import type { IconName } from '@/domain/types';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { Icon } from './Icon';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'link' | 'danger';
  size?: 'md' | 'sm';
  fullWidth?: boolean;
  pill?: boolean;
  iconName?: IconName;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

export const Button = React.memo(function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  fullWidth,
  pill = false,
  iconName,
  disabled = false,
  accessibilityLabel,
  testID,
}: ButtonProps) {
  const theme = useTheme();

  const handlePress = () => {
    if (disabled) return;
    if (variant === 'danger') haptics.medium();
    else if (variant === 'primary') haptics.light();
    else haptics.selection();
    onPress();
  };

  const isLink = variant === 'link';
  const isSmall = size === 'sm';
  const isFullWidth = fullWidth ?? (!isLink && !isSmall);

  const bg =
    variant === 'secondary'
      ? theme.colors.bgSurface
      : variant === 'danger'
        ? theme.colors.semanticDangerBg
        : isLink
          ? 'transparent'
          : theme.colors.actionPrimary;

  const color =
    variant === 'primary'
      ? theme.colors.textOnPrimary
      : variant === 'danger'
        ? theme.colors.semanticDanger
        : variant === 'link'
          ? theme.colors.textLink
          : theme.colors.textPrimary;

  const borderColor =
    variant === 'secondary'
      ? theme.colors.borderStrong
      : variant === 'danger'
        ? theme.colors.semanticDangerBorder
        : 'transparent';

  return (
    <button
      type="button"
      onClick={handlePress}
      disabled={disabled}
      data-testid={testID}
      aria-label={accessibilityLabel ?? label}
      className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 font-semibold transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 ${
        isFullWidth ? 'w-full' : 'shrink-0 self-start'
      } ${pill ? 'rounded-full' : 'rounded-[14px]'} ${
        isSmall ? 'px-3.5 py-1 text-[13px]' : isLink ? 'px-2 py-2 text-[13px]' : 'px-4 py-2 text-[15px]'
      } ${variant === 'secondary' || variant === 'danger' ? 'border' : ''}`}
      style={{
        backgroundColor: bg,
        color,
        borderColor,
      }}
    >
      {iconName ? <Icon name={iconName} size={theme.sizes.iconSm} color={color} /> : null}
      <span className="truncate">{label}</span>
    </button>
  );
});
