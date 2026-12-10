import React from 'react';
import { Icon } from '@/components/ui/Icon';
import { welcomeTokens } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export interface HomeSkylineHeaderProps {
  initials: string;
  greeting: string;
  displayName: string;
  avatarA11y: string;
  languageA11y: string;
  onPressProfile: () => void;
  onPressLanguage: () => void;
}

export function HomeSkylineHeader({
  initials,
  greeting,
  displayName,
  avatarA11y,
  languageA11y,
  onPressProfile,
  onPressLanguage,
}: HomeSkylineHeaderProps) {
  const theme = useTheme();
  const isDark = theme.mode === 'dark';
  const skyColor = isDark ? welcomeTokens.homeSkyDark : welcomeTokens.homeSkyLight;

  return (
    <div
      className="relative h-[188px] w-full overflow-hidden sm:h-[216px]"
      style={{ backgroundColor: skyColor }}
    >
      <img
        src={isDark ? '/assets/home/header-dark.jpg' : '/assets/home/header-light.jpg'}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isDark
            ? `linear-gradient(180deg, rgba(5,35,59,0.68) 0%, rgba(5,35,59,0.18) 28%, rgba(8,18,26,0) 54%, rgba(8,18,26,0.72) 82%, ${theme.colors.bgCanvas} 100%)`
            : `linear-gradient(180deg, rgba(238,246,255,0.72) 0%, rgba(238,246,255,0.26) 28%, rgba(243,245,247,0) 54%, rgba(243,245,247,0.72) 82%, ${theme.colors.bgCanvas} 100%)`,
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 pt-4">
        <button
          type="button"
          onClick={onPressProfile}
          aria-label={avatarA11y}
          className="flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-center gap-3 text-left transition-opacity hover:opacity-85"
        >
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold"
            style={{
              backgroundColor: theme.colors.actionPrimary,
              color: theme.colors.textOnPrimary,
            }}
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px]" style={{ color: theme.colors.textSecondary }}>
              {greeting}
            </p>
            <p
              className="truncate text-[15px] font-semibold"
              style={{ color: theme.colors.textPrimary }}
            >
              {displayName}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onPressLanguage}
          aria-label={languageA11y}
          className="relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-opacity hover:opacity-85"
          style={{
            backgroundColor: theme.colors.bgSurface,
            borderColor: theme.colors.borderSubtle,
          }}
        >
          <Icon name="Globe" size={theme.sizes.iconMd} color={theme.colors.textPrimary} />
          <span
            className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full border"
            style={{
              backgroundColor: theme.colors.actionPrimary,
              borderColor: theme.colors.bgSurface,
            }}
          />
        </button>
      </div>
    </div>
  );
}
