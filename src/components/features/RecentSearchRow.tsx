import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import type { RecentSearch } from '@/domain/types';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

export interface RecentSearchRowProps {
  item: RecentSearch;
  onPress: (item: RecentSearch) => void;
  subtitle?: string;
  showDivider?: boolean;
}

/**
 * Uber-style recent search row: soft circular clock icon badge, scannable query
 * title + muted caption, and crisp inset bottom hairline divider.
 */
export const RecentSearchRow = React.memo(function RecentSearchRow({
  item,
  onPress,
  subtitle,
  showDivider = false,
}: RecentSearchRowProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View>
      <Pressable
        onPress={() => {
          haptics.selection();
          onPress(item);
        }}
        accessibilityRole="button"
        accessibilityLabel={item.query}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={styles.clockCircle}>
          <Icon name="Clock" size={theme.sizes.iconMd} color={theme.colors.textPrimary} />
        </View>
        <View style={styles.textWrap}>
          <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={styles.query}>
            {item.query}
          </Text>
          {subtitle ? (
            <Text maxFontSizeMultiplier={1.25} numberOfLines={1} style={styles.subtitle}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <Icon name="ArrowUpRight" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
      </Pressable>
      {showDivider ? <View style={styles.divider} /> : null}
    </View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    row: {
      minHeight: theme.spacing.tapMin + theme.spacing.xs,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.xs,
      paddingVertical: theme.spacing.sm,
      gap: theme.spacing.md,
      borderRadius: theme.radius.md,
    },
    clockCircle: {
      width: theme.sizes.iconBox,
      height: theme.sizes.iconBox,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgField,
      alignItems: 'center',
      justifyContent: 'center',
    },
    textWrap: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    query: {
      ...theme.typography.cardTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    subtitle: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
    },
    divider: {
      height: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
      marginLeft: theme.spacing.xs + theme.sizes.iconBox + theme.spacing.md,
    },
    pressed: {
      backgroundColor: theme.colors.bgHover,
    },
  });
  return styles;
}
