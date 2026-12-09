import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, type Theme } from '@/theme/useTheme';

export interface StatNumberProps {
  value: string | number;
  label?: string;
  delta?: string;
  caption?: string;
  tone?: 'light' | 'dark' | 'brand';
  compact?: boolean;
}

/**
 * Large tabular-numeral metric display (40px/500 default, 24px/500 compact)
 * with optional inline meta delta and muted comparison caption.
 */
export const StatNumber = React.memo(function StatNumber({
  value,
  label,
  delta,
  caption,
  tone = 'light',
  compact = false,
}: StatNumberProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const valueColor =
    tone === 'dark'
      ? styles.valueOnDark
      : tone === 'brand'
        ? styles.valueOnBrand
        : styles.valueOnLight;

  const mutedColor =
    tone === 'dark'
      ? styles.mutedOnDark
      : tone === 'brand'
        ? styles.mutedOnBrand
        : styles.mutedOnLight;

  return (
    <View style={styles.root}>
      {label ? <Text style={[styles.label, mutedColor]}>{label}</Text> : null}
      <View style={styles.valueRow}>
        <Text
          maxFontSizeMultiplier={1.25}
          style={[compact ? styles.compactValue : styles.bigValue, valueColor]}
        >
          {String(value)}
        </Text>
        {delta ? (
          <Text maxFontSizeMultiplier={1.2} style={[styles.delta, mutedColor]}>
            {delta}
          </Text>
        ) : null}
      </View>
      {caption ? <Text style={[styles.caption, mutedColor]}>{caption}</Text> : null}
    </View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    root: {
      gap: theme.spacing.xxs,
    },
    label: {
      ...theme.typography.caption,
    },
    valueRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    bigValue: {
      ...theme.typography.statNumber,
      fontVariant: ['tabular-nums'],
    },
    compactValue: {
      ...theme.typography.kpi,
      fontVariant: ['tabular-nums'],
    },
    delta: {
      ...theme.typography.meta,
      fontVariant: ['tabular-nums'],
    },
    caption: {
      ...theme.typography.caption,
    },
    valueOnLight: {
      color: theme.colors.textPrimary,
    },
    valueOnDark: {
      color: theme.colors.textOnDark,
    },
    valueOnBrand: {
      color: theme.colors.textOnPrimary,
    },
    mutedOnLight: {
      color: theme.colors.textMuted,
    },
    mutedOnDark: {
      color: theme.colors.textOnDarkMuted,
    },
    mutedOnBrand: {
      color: theme.colors.textOnBrandMuted,
    },
  });
  return styles;
}
