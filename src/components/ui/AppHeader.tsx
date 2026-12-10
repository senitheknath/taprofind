import React, { type ReactNode } from 'react';
import { useStrings } from '@/content/useStrings';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { Icon } from './Icon';

export interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  variant?: 'default' | 'large';
  hairline?: boolean;
  onBackPress?: () => void;
  rightSlot?: ReactNode;
  children?: ReactNode;
}

export const AppHeader = React.memo(function AppHeader({
  title,
  subtitle,
  eyebrow,
  variant = 'default',
  hairline = true,
  onBackPress,
  rightSlot,
  children,
}: AppHeaderProps) {
  const theme = useTheme();
  const strings = useStrings();
  const isLarge = variant === 'large';

  return (
    <header
      className={`sticky top-0 z-20 w-full ${hairline ? 'border-b' : ''}`}
      style={{
        backgroundColor: theme.colors.bgSurface,
        borderColor: theme.colors.borderSubtle,
      }}
    >
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 pt-3 pb-3">
        {onBackPress || rightSlot || (!isLarge && (title || eyebrow || subtitle)) ? (
          <div className="flex items-center gap-2.5">
            {onBackPress ? (
              <button
                type="button"
                onClick={() => {
                  haptics.selection();
                  onBackPress();
                }}
                aria-label={strings.common.backA11y}
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
                style={{ backgroundColor: theme.colors.bgField }}
              >
                <Icon name="ChevronLeft" size={theme.sizes.iconLg} color={theme.colors.textPrimary} />
              </button>
            ) : null}

            <div className="min-w-0 flex-1">
              {!isLarge && eyebrow ? (
                <p
                  className="truncate text-xs font-semibold"
                  style={{ color: theme.colors.textLink }}
                >
                  {eyebrow}
                </p>
              ) : null}
              {!isLarge && title ? (
                <h1
                  className="line-clamp-2"
                  style={{ ...theme.typography.screenTitle, color: theme.colors.textPrimary }}
                >
                  {title}
                </h1>
              ) : null}
              {!isLarge && subtitle ? (
                <p
                  className="line-clamp-2 text-[12.5px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {subtitle}
                </p>
              ) : null}
            </div>

            {rightSlot ? <div className="flex shrink-0 items-center gap-1.5">{rightSlot}</div> : null}
          </div>
        ) : null}

        {isLarge && title ? (
          <div className="flex flex-col gap-0.5">
            {eyebrow ? (
              <p
                className="truncate text-xs font-semibold"
                style={{ color: theme.colors.textLink }}
              >
                {eyebrow}
              </p>
            ) : null}
            <h1
              className="line-clamp-2"
              style={{ ...theme.typography.largeTitle, color: theme.colors.textPrimary }}
            >
              {title}
            </h1>
            {subtitle ? (
              <p className="text-[13px]" style={{ color: theme.colors.textMuted }}>
                {subtitle}
              </p>
            ) : null}
          </div>
        ) : null}

        {children}
      </div>
    </header>
  );
});
