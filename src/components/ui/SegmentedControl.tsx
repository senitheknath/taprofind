import React from 'react';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  selectedValue: T;
  onSelect: (value: T) => void;
  disabled?: boolean;
}

export function SegmentedControl<T extends string>({
  options,
  selectedValue,
  onSelect,
  disabled = false,
}: SegmentedControlProps<T>) {
  const theme = useTheme();
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === selectedValue),
  );
  const count = Math.max(1, options.length);

  return (
    <div
      role="tablist"
      className="relative flex w-full rounded-full border p-1"
      style={{
        backgroundColor: theme.colors.bgSurface,
        borderColor: theme.colors.borderSubtle,
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-full transition-transform duration-200 ease-out"
        style={{
          width: `calc((100% - 8px) / ${count})`,
          transform: `translateX(${selectedIndex * 100}%)`,
          backgroundColor: theme.colors.actionPrimary,
        }}
      />
      {options.map((option) => {
        const isSelected = option.value === selectedValue;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-label={option.label}
            aria-selected={isSelected}
            disabled={disabled}
            onClick={() => {
              if (!disabled && !isSelected) {
                haptics.selection();
                onSelect(option.value);
              }
            }}
            className="relative z-10 flex h-11 flex-1 cursor-pointer items-center justify-center rounded-full px-2 text-[13px] font-medium transition-colors disabled:cursor-not-allowed"
            style={{
              color: isSelected ? theme.colors.textOnPrimary : theme.colors.textSecondary,
            }}
          >
            <span className="truncate">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
