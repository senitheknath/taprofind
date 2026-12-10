import React from 'react';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { Chip } from './Chip';
import { Icon } from './Icon';

export interface FilterChipOption<T extends string = string> {
  key: T;
  label: string;
  count?: number;
  dotTone?: 'primary' | 'neutral' | 'danger';
}

export interface FilterTableBarProps<T extends string = string> {
  filters: readonly FilterChipOption<T>[];
  selectedKey: T;
  onSelect: (key: T) => void;
  sortLabel?: string;
  sortActive?: boolean;
  onToggleSort?: () => void;
  summaryText?: string;
}

export function FilterTableBar<T extends string = string>({
  filters,
  selectedKey,
  onSelect,
  sortLabel,
  sortActive = false,
  onToggleSort,
  summaryText,
}: FilterTableBarProps<T>) {
  const theme = useTheme();

  return (
    <div className="flex flex-col gap-1.5">
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5">
        {filters.map((filter) => (
          <Chip
            key={filter.key}
            label={filter.label}
            count={filter.count}
            dotTone={filter.dotTone}
            selected={selectedKey === filter.key}
            onPress={() => onSelect(filter.key)}
          />
        ))}
        {sortLabel && onToggleSort ? (
          <button
            type="button"
            onClick={() => {
              haptics.selection();
              onToggleSort();
            }}
            aria-label={sortLabel}
            aria-pressed={sortActive}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12.5px] whitespace-nowrap transition-opacity hover:opacity-85"
            style={{
              backgroundColor: sortActive ? theme.colors.brandBlueTint9 : theme.colors.bgField,
              borderColor: sortActive ? theme.colors.borderAccent : theme.colors.borderSubtle,
              color: sortActive ? theme.colors.textLink : theme.colors.textSecondary,
              fontWeight: sortActive ? 600 : 400,
            }}
          >
            <Icon
              name="Sliders"
              size={theme.sizes.iconXs}
              color={sortActive ? theme.colors.textLink : theme.colors.textSecondary}
            />
            <span>{sortLabel}</span>
          </button>
        ) : null}
      </div>

      {summaryText ? (
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium tabular-nums" style={{ color: theme.colors.textMuted }}>
            {summaryText}
          </p>
        </div>
      ) : null}
    </div>
  );
}
