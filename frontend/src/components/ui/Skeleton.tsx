import React, { type CSSProperties } from 'react';
import { useTheme } from '@/theme/useTheme';

export interface SkeletonProps {
  width?: number | string;
  height?: number;
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | 'pill';
  style?: CSSProperties;
  className?: string;
}

export const Skeleton = React.memo(function Skeleton({
  width = '100%',
  height = 16,
  rounded = 'md',
  style,
  className = '',
}: SkeletonProps) {
  const theme = useTheme();
  const borderRadius =
    rounded === 'pill'
      ? theme.radius.pill
      : rounded === 'xl'
        ? theme.radius.xl
        : rounded === 'lg'
          ? theme.radius.lg
          : rounded === 'sm'
            ? theme.radius.sm
            : theme.radius.md;

  return (
    <div
      aria-hidden="true"
      className={`animate-skeleton overflow-hidden ${className}`}
      style={{
        width,
        height,
        borderRadius,
        backgroundColor: theme.colors.bgField,
        ...style,
      }}
    />
  );
});
