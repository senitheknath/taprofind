import React from 'react';
import { ArrowRight } from 'lucide-react';
import { welcomeTokens as tokens } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill={tokens.googleBlue}
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill={tokens.googleGreen}
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill={tokens.googleYellow}
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill={tokens.googleRed}
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function WelcomeAction({
  label,
  onPress,
  secondary = false,
  variant,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  variant?: 'primary' | 'google' | 'secondary';
  disabled?: boolean;
}) {
  const resolvedVariant = variant ?? (secondary ? 'secondary' : 'primary');

  const handlePress = () => {
    if (disabled) return;
    if (resolvedVariant === 'secondary') haptics.selection();
    else haptics.light();
    onPress();
  };

  if (resolvedVariant === 'secondary') {
    return (
      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        onClick={handlePress}
        className="mx-auto inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-[14px] px-5 py-3 text-[15px] font-medium transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
        style={{ color: tokens.secondaryText }}
      >
        {label}
      </button>
    );
  }

  if (resolvedVariant === 'google') {
    return (
      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        onClick={handlePress}
        className="flex h-[58px] w-full cursor-pointer items-center justify-center gap-3 rounded-[18px] border-[1.5px] px-5 text-[16.5px] font-semibold transition-all duration-150 hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        style={{
          backgroundColor: tokens.googleButtonBg,
          borderColor: tokens.googleButtonBorder,
          color: tokens.white,
        }}
      >
        <GoogleMark />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={label}
      onClick={handlePress}
      className="group flex h-[58px] w-full cursor-pointer items-center justify-between rounded-[18px] px-5 text-[16.5px] font-semibold shadow-xl transition-all duration-150 hover:brightness-[0.98] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      style={{
        backgroundColor: tokens.white,
        color: tokens.darkNavy,
      }}
    >
      <span className="w-6" aria-hidden="true" />
      <span className="flex-1 text-center">{label}</span>
      <span
        className="flex w-6 items-center justify-end transition-transform duration-150 group-hover:translate-x-1"
        aria-hidden="true"
      >
        <ArrowRight size={20} strokeWidth={2} color={tokens.darkNavy} />
      </span>
    </button>
  );
}
