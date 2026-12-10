import React from 'react';
import { useStrings } from '@/content/useStrings';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { MAX_QUERY_LENGTH } from '@/utils/sanitizeQuery';
import { Icon } from './Icon';

export interface SearchBarProps {
  value?: string;
  placeholder?: string;
  onChangeText?: (text: string) => void;
  onSubmit?: () => void;
  onPressFilter?: () => void;
  rightChipLabel?: string;
  onPressRightChip?: () => void;
  rightChipAccessibilityLabel?: string;
  accessibilityLabel?: string;
}

export type SearchFieldProps = SearchBarProps;

export const SearchBar = React.memo(function SearchBar({
  value = '',
  placeholder,
  onChangeText,
  onSubmit,
  onPressFilter,
  rightChipLabel,
  onPressRightChip,
  rightChipAccessibilityLabel,
  accessibilityLabel,
}: SearchBarProps) {
  const theme = useTheme();
  const strings = useStrings();
  const resolvedPlaceholder = placeholder ?? strings.header.searchPlaceholder;

  return (
    <div
      className="flex min-h-[48px] w-full items-center gap-2 rounded-2xl pr-1.5 pl-4"
      style={{ backgroundColor: theme.colors.bgField }}
    >
      <span className="flex shrink-0 items-center justify-center">
        <Icon name="Search" size={theme.sizes.iconMd} color={theme.colors.textMuted} />
      </span>

      <input
        type="search"
        value={value}
        onChange={(e) => onChangeText?.(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onSubmit?.();
          }
        }}
        placeholder={resolvedPlaceholder}
        maxLength={MAX_QUERY_LENGTH}
        aria-label={accessibilityLabel ?? resolvedPlaceholder}
        className="min-h-[44px] w-full flex-1 bg-transparent py-2 text-[15px] outline-none placeholder:opacity-70"
        style={{ color: theme.colors.textPrimary }}
      />

      {rightChipLabel && onPressRightChip ? (
        <button
          type="button"
          onClick={() => {
            haptics.selection();
            onPressRightChip();
          }}
          aria-label={rightChipAccessibilityLabel ?? rightChipLabel}
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center pr-1 transition-opacity hover:opacity-80"
        >
          <span
            className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
            style={{
              backgroundColor: theme.colors.bgSurface,
              color: theme.colors.textPrimary,
            }}
          >
            <Icon name="Globe" size={theme.sizes.iconSm} color={theme.colors.actionPrimary} />
            <span>{rightChipLabel}</span>
          </span>
        </button>
      ) : onPressFilter ? (
        <button
          type="button"
          onClick={() => {
            haptics.selection();
            onPressFilter();
          }}
          aria-label={strings.header.filterA11y}
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[14px] transition-opacity hover:opacity-80"
        >
          <Icon name="Sliders" size={theme.sizes.iconMd} color={theme.colors.textPrimary} />
        </button>
      ) : null}
    </div>
  );
});

export const SearchField = SearchBar;
