import React from 'react';
import { welcomeTokens } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export interface PaginationDotsProps {
  count: number;
  activeIndex: number;
  inverse?: boolean;
}

export const PaginationDots = React.memo(function PaginationDots({
  count,
  activeIndex,
  inverse = false,
}: PaginationDotsProps) {
  const theme = useTheme();

  return (
    <div
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={activeIndex + 1}
      className="flex items-center justify-center gap-2"
    >
      {Array.from({ length: count }, (_, idx) => {
        const isActive = idx === activeIndex;
        return (
          <span
            key={idx}
            className="h-2 rounded-full transition-all duration-200"
            style={{
              width: isActive ? theme.sizes.dotActiveWidth : theme.sizes.dotMd,
              backgroundColor: isActive
                ? inverse
                  ? welcomeTokens.white
                  : theme.colors.actionPrimary
                : inverse
                  ? welcomeTokens.dotInactive
                  : theme.colors.dotInactive,
            }}
          />
        );
      })}
    </div>
  );
});
