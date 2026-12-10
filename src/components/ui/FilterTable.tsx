import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme, type Theme } from '@/theme/useTheme';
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

/**
 * Beautiful UI Filter Table Header: horizontally scrollable live-filter status pills,
 * optional sortable header pill, and compact tabular count readout.
 */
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
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScroll}
      >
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
          <Pressable
            onPress={() => {
              haptics.selection();
              onToggleSort();
            }}
            accessibilityRole="button"
            accessibilityLabel={sortLabel}
            accessibilityState={{ selected: sortActive }}
            style={({ pressed }) => [
              styles.sortPill,
              sortActive && styles.sortPillActive,
              pressed && styles.pressed,
            ]}
          >
            <Icon
              name="Sliders"
              size={theme.sizes.iconXs}
              color={sortActive ? theme.colors.textLink : theme.colors.textSecondary}
            />
            <Text
              maxFontSizeMultiplier={1.2}
              style={[styles.sortText, sortActive && styles.sortTextActive]}
            >
              {sortLabel}
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>

      {summaryText ? (
        <View style={styles.summaryRow}>
          <Text maxFontSizeMultiplier={1.25} style={styles.summaryText}>
            {summaryText}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    container: {
      gap: theme.spacing.xs,
    },
    chipsScroll: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.xxs,
    },
    sortPill: {
      minHeight: theme.spacing.tapMin,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      borderRadius: theme.radius.pill,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      backgroundColor: theme.colors.bgField,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    sortPillActive: {
      backgroundColor: theme.colors.brandBlueTint9,
      borderColor: theme.colors.borderAccent,
    },
    sortText: {
      ...theme.typography.footer,
      color: theme.colors.textSecondary,
    },
    sortTextActive: {
      color: theme.colors.textLink,
      fontFamily: theme.fontFamilies.headingSemiBold,
    },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    summaryText: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      fontVariant: ['tabular-nums'],
    },
    pressed: {
      opacity: 0.8,
    },
  });
  return styles;
}
