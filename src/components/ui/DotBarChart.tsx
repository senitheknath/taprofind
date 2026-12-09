import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, type Theme } from '@/theme/useTheme';

export interface DotBarItem {
  id: string;
  label: string;
  value: number;
  highlighted?: boolean;
}

export interface DotBarChartProps {
  items: DotBarItem[];
  rows?: number;
  tone?: 'light' | 'dark';
  tooltipValue?: string;
}

/**
 * Reference-style pixel-column / dot-matrix bar chart for REAL quantitative data
 * (e.g. published guide counts per category). Never use for decorative/invented stats.
 */
export const DotBarChart = React.memo(function DotBarChart({
  items,
  rows = 8,
  tone = 'light',
  tooltipValue,
}: DotBarChartProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  if (!items.length) return null;

  const maxVal = Math.max(1, ...items.map((item) => item.value));
  const rowIndices = Array.from({ length: rows }, (_, idx) => rows - 1 - idx);

  return (
    <View style={styles.root} accessibilityRole="summary">
      <View style={styles.columnsRow}>
        {items.map((item) => {
          const filledRows =
            item.value <= 0 ? 0 : Math.max(1, Math.round((item.value / maxVal) * rows));
          const isHighlighted = Boolean(item.highlighted);

          return (
            <View key={item.id} style={styles.columnWrap}>
              {isHighlighted && tooltipValue ? (
                <View style={[styles.tooltip, tone === 'dark' ? styles.tooltipOnDark : styles.tooltipOnLight]}>
                  <Text
                    maxFontSizeMultiplier={1.15}
                    numberOfLines={1}
                    style={[
                      styles.tooltipText,
                      tone === 'dark' ? styles.tooltipTextOnDark : styles.tooltipTextOnLight,
                    ]}
                  >
                    {tooltipValue}
                  </Text>
                </View>
              ) : (
                <View style={styles.tooltipSpacer} />
              )}

              <View style={styles.dotsColumn}>
                {rowIndices.map((rowIdx) => {
                  const active = rowIdx < filledRows;
                  return (
                    <View
                      key={rowIdx}
                      style={[
                        styles.dot,
                        active
                          ? isHighlighted
                            ? styles.dotHighlighted
                            : tone === 'dark'
                              ? styles.dotFilledOnDark
                              : styles.dotFilledOnLight
                          : styles.dotEmpty,
                      ]}
                    />
                  );
                })}
              </View>

              <Text
                maxFontSizeMultiplier={1.15}
                numberOfLines={1}
                style={[styles.axisLabel, tone === 'dark' ? styles.axisLabelOnDark : styles.axisLabelOnLight]}
              >
                {item.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
});

export interface SplitBarProps {
  leftValue: number;
  rightValue: number;
  leftLabel: string;
  rightLabel: string;
  tone?: 'brand' | 'light';
}

/**
 * Reference-style split progress bar with high-contrast segments and end-aligned labels
 * for real two-part breakdowns (e.g., completed vs remaining steps, or published vs total).
 */
export const SplitBar = React.memo(function SplitBar({
  leftValue,
  rightValue,
  leftLabel,
  rightLabel,
  tone = 'brand',
}: SplitBarProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const total = Math.max(1, leftValue + rightValue);
  const leftFlexStyle = useMemo(() => ({ flex: Math.max(0.15, leftValue / total) }), [leftValue, total]);
  const rightFlexStyle = useMemo(() => ({ flex: Math.max(0.15, rightValue / total) }), [rightValue, total]);

  return (
    <View style={styles.splitRoot}>
      <View style={styles.splitTrack}>
        <View style={[styles.splitLeft, leftFlexStyle]}>
          <Text maxFontSizeMultiplier={1.2} style={styles.splitLeftText}>
            {leftValue}
          </Text>
        </View>
        <View style={[styles.splitRight, rightFlexStyle]}>
          <Text maxFontSizeMultiplier={1.2} style={styles.splitRightText}>
            {rightValue}
          </Text>
        </View>
      </View>
      <View style={styles.splitLabelsRow}>
        <Text
          maxFontSizeMultiplier={1.2}
          style={[styles.splitLegend, tone === 'brand' ? styles.splitLegendOnBrand : styles.splitLegendOnLight]}
        >
          {leftLabel}
        </Text>
        <Text
          maxFontSizeMultiplier={1.2}
          style={[styles.splitLegend, tone === 'brand' ? styles.splitLegendOnBrand : styles.splitLegendOnLight]}
        >
          {rightLabel}
        </Text>
      </View>
    </View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    root: {
      gap: theme.spacing.sm,
    },
    columnsRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: theme.spacing.xs,
    },
    columnWrap: {
      flex: 1,
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    tooltipSpacer: {
      height: theme.spacing.xl,
    },
    tooltip: {
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xxs,
      borderRadius: theme.radius.sm,
      ...theme.elevation.floating,
    },
    tooltipOnLight: {
      backgroundColor: theme.colors.bgHeroDark,
    },
    tooltipOnDark: {
      backgroundColor: theme.colors.bgSurface,
    },
    tooltipText: {
      ...theme.typography.tabLabel,
      fontVariant: ['tabular-nums'],
    },
    tooltipTextOnLight: {
      color: theme.colors.textOnDark,
    },
    tooltipTextOnDark: {
      color: theme.colors.textPrimary,
    },
    dotsColumn: {
      gap: theme.spacing.xxs,
      alignItems: 'center',
    },
    dot: {
      width: theme.sizes.dotMd,
      height: theme.sizes.pixelCell,
      borderRadius: theme.radius.xs,
    },
    dotEmpty: {
      backgroundColor: theme.colors.dotInactive,
    },
    dotFilledOnLight: {
      backgroundColor: theme.colors.dotActiveDark,
    },
    dotFilledOnDark: {
      backgroundColor: theme.colors.textOnDark,
    },
    dotHighlighted: {
      backgroundColor: theme.colors.accentCyan,
    },
    axisLabel: {
      ...theme.typography.tabLabel,
      textAlign: 'center',
    },
    axisLabelOnLight: {
      color: theme.colors.textMuted,
    },
    axisLabelOnDark: {
      color: theme.colors.textOnDarkMuted,
    },
    splitRoot: {
      gap: theme.spacing.sm,
    },
    splitTrack: {
      flexDirection: 'row',
      gap: theme.spacing.xs,
      minHeight: theme.spacing.tapMin,
    },
    splitLeft: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.md,
      justifyContent: 'center',
    },
    splitRight: {
      backgroundColor: theme.colors.bgHeroDark,
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.md,
      justifyContent: 'center',
    },
    splitLeftText: {
      ...theme.typography.agency,
      color: theme.colors.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    splitRightText: {
      ...theme.typography.agency,
      color: theme.colors.textOnDark,
      fontVariant: ['tabular-nums'],
    },
    splitLabelsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
    splitLegend: {
      ...theme.typography.caption,
    },
    splitLegendOnBrand: {
      color: theme.colors.textOnBrandMuted,
    },
    splitLegendOnLight: {
      color: theme.colors.textMuted,
    },
  });
  return styles;
}
