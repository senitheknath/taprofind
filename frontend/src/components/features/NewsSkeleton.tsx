import React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/theme/useTheme';

const ROWS = [0, 1, 2, 3, 4] as const;

export function NewsSkeleton({ count = 5 }: { count?: number }) {
  const theme = useTheme();
  const items = ROWS.slice(0, Math.max(1, Math.min(count, ROWS.length)));

  return (
    <div
      className="overflow-hidden rounded-3xl border"
      style={{
        backgroundColor: theme.colors.bgSurface,
        borderColor: theme.colors.borderSubtle,
      }}
    >
      {items.map((idx) => (
        <div key={idx}>
          <div className="flex items-start gap-3 px-4 py-3">
            <Skeleton width={92} height={92} rounded="md" className="shrink-0" />
            <div className="flex flex-1 flex-col gap-2 pt-0.5">
              <Skeleton width="92%" height={16} />
              <Skeleton width="74%" height={16} />
              <Skeleton width="86%" height={12} />
              <Skeleton width="42%" height={12} />
            </div>
          </div>
          {idx < items.length - 1 ? (
            <div
              className="ml-4 h-px"
              style={{ backgroundColor: theme.colors.borderSubtle }}
            />
          ) : null}
        </div>
      ))}
    </div>
  );
}
