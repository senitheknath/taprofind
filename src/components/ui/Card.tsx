import React, { type CSSProperties, type ReactNode } from 'react';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

export type CardVariant = 'white' | 'dark' | 'brand' | 'surface' | 'inset' | 'floating';

export interface CardProps {
  children: ReactNode;
  style?: CSSProperties;
  className?: string;
  noPadding?: boolean;
  variant?: CardVariant;
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

export const Card = React.memo(function Card({
  children,
  style,
  className = '',
  noPadding = false,
  variant = 'white',
  onPress,
  accessibilityLabel,
  testID,
}: CardProps) {
  const theme = useTheme();

  const backgroundColor =
    variant === 'dark'
      ? theme.colors.bgHeroDark
      : variant === 'brand'
        ? theme.colors.bgBrand
        : variant === 'inset'
          ? theme.colors.bgInset
          : variant === 'floating'
            ? theme.colors.bgElevated
            : theme.colors.bgSurface;

  const baseStyle: CSSProperties = {
    backgroundColor,
    borderRadius: variant === 'inset' ? theme.radius.md : theme.radius.xl,
    padding: noPadding ? 0 : theme.spacing.xl,
    boxShadow:
      variant === 'floating' ? '0 8px 24px rgba(12, 27, 39, 0.12)' : undefined,
    ...style,
  };

  if (!onPress) {
    return (
      <div
        data-testid={testID}
        className={`overflow-hidden ${className}`}
        style={baseStyle}
      >
        {children}
      </div>
    );
  }

  return (
    <button
      type="button"
      data-testid={testID}
      aria-label={accessibilityLabel}
      onClick={() => {
        haptics.light();
        onPress();
      }}
      className={`block w-full cursor-pointer overflow-hidden text-left transition-transform duration-150 hover:brightness-[0.985] active:scale-[0.985] ${className}`}
      style={baseStyle}
    >
      {children}
    </button>
  );
});
