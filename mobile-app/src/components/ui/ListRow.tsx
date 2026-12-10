import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { IconName } from '@/domain/types';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { Icon } from './Icon';

export interface ListRowProps {
  iconName: IconName;
  title: string;
  subtitle?: string;
  rightLabel?: string;
  iconTone?: 'neutral' | 'soft' | 'solid';
  trailingIcon?: 'ChevronRight' | 'ArrowUpRight' | 'none';
  onPress: () => void;
  showDivider?: boolean;
  accessibilityLabel?: string;
}

/**
 * Reference-style list row: 40px rounded thumbnail on the left (14px radius),
 * left-aligned title, muted secondary line, and clean trailing chevron or arrow-up-right.
 */
export const ListRow = React.memo(function ListRow({
  iconName,
  title,
  subtitle,
  rightLabel,
  iconTone = 'neutral',
  trailingIcon = 'ChevronRight',
  onPress,
  showDivider = false,
  accessibilityLabel,
}: ListRowProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const computedA11yLabel = accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title);
  const isSolid = iconTone === 'solid';
  const isSoft = iconTone === 'soft';

  return (
    <View>
      <Pressable
        onPress={() => {
          haptics.selection();
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={computedA11yLabel}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View
          style={[
            styles.iconContainer,
            isSolid ? styles.solidIconBox : isSoft ? styles.softIconBox : styles.neutralIconBox,
          ]}
        >
          <Icon
            name={iconName}
            size={theme.sizes.iconMd}
            color={
              isSolid
                ? theme.colors.textOnPrimary
                : isSoft
                  ? theme.colors.actionPrimary
                  : theme.colors.textPrimary
            }
          />
        </View>
        <View style={styles.textContainer}>
          <Text maxFontSizeMultiplier={1.3} style={styles.title}>
            {title}
          </Text>
          {subtitle ? (
            <Text maxFontSizeMultiplier={1.3} style={styles.subtitle}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {rightLabel ? (
          <Text maxFontSizeMultiplier={1.25} numberOfLines={1} style={styles.rightLabel}>
            {rightLabel}
          </Text>
        ) : null}
        {trailingIcon !== 'none' ? (
          <Icon name={trailingIcon} size={theme.sizes.iconSm} color={theme.colors.textMuted} />
        ) : null}
      </Pressable>
      {showDivider ? <View style={styles.insetDivider} /> : null}
    </View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    row: {
      minHeight: theme.spacing.tapMin + theme.spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.md,
    },
    insetDivider: {
      height: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
      marginLeft: theme.spacing.lg + theme.sizes.iconBox + theme.spacing.md,
    },
    iconContainer: {
      width: theme.sizes.iconBox,
      height: theme.sizes.iconBox,
      borderRadius: theme.radius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    neutralIconBox: {
      backgroundColor: theme.colors.bgField,
    },
    softIconBox: {
      backgroundColor: theme.colors.actionPrimarySoft,
    },
    solidIconBox: {
      backgroundColor: theme.colors.actionPrimary,
    },
    textContainer: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    title: {
      ...theme.typography.bodyMedium,
      color: theme.colors.textPrimary,
    },
    subtitle: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
    },
    rightLabel: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
      fontVariant: ['tabular-nums'],
    },
    pressed: {
      backgroundColor: theme.colors.bgHover,
    },
  });
  return styles;
}
