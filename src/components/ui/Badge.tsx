import React from 'react';
import { useStrings } from '@/content/useStrings';
import type { ServiceType } from '@/domain/types';
import { useTheme } from '@/theme/useTheme';

export interface BadgeProps {
  type: ServiceType;
}

export const Badge = React.memo(function Badge({ type }: BadgeProps) {
  const theme = useTheme();
  const strings = useStrings();

  const label =
    type === 'form'
      ? strings.search.badges.form
      : type === 'gazette'
        ? strings.search.badges.gazette
        : strings.search.badges.guide;

  const bg =
    type === 'form'
      ? theme.colors.bgField
      : type === 'gazette'
        ? theme.colors.brandBlueTint6
        : theme.colors.brandBlueTint9;

  const borderColor = type === 'guide' ? theme.colors.borderAccent : theme.colors.borderSubtle;
  const color =
    type === 'form'
      ? theme.colors.textPrimary
      : type === 'gazette'
        ? theme.colors.textSecondary
        : theme.colors.textLink;

  return (
    <span
      className="inline-flex items-center self-start rounded-[6px] border px-2 py-0.5 text-xs font-semibold tracking-wide"
      style={{
        backgroundColor: bg,
        borderColor,
        color,
      }}
    >
      {label}
    </span>
  );
});
