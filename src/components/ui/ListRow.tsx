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
  iconTone?: 'soft' | 'solid';
  onPress: () => void;
  showDivider?: boolean;
  accessibilityLabel?: string;
}

/**
 * Apple iOS Settings style grouped row with leading icon badge, optional
 * trailing detail label, chevron, and text-aligned inset hairline divider.
 */
export const ListRow = React.memo(function ListRow({
  iconName,
  title,
  subtitle,
  rightLabel,
  iconTone = 'soft',
  onPress,
  showDivider = false,
  accessibilityLabel,
}: ListRowProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const computedA11yLabel = accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title);
  const isSolid = iconTone === 'solid';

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
        <View style={[styles.iconContainer, isSolid ? styles.solidIconBox : styles.softIconBox]}>
          <Icon
            name={iconName}
            size={theme.sizes.iconMd}
            color={isSolid ? theme.colors.textOnPrimary : theme.colors.actionPrimary}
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
        <Icon name="ChevronRight" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
      </Pressable>
      {showDivider ? <View style={styles.insetDivider} /> : null}
    </View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    row: {
      minHeight: theme.spacing.tapMin + theme.spacing.sm,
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
      borderRadius: theme.radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    softIconBox: {
      backgroundColor: theme.colors.brandBlueTint9,
    },
    solidIconBox: {
      backgroundColor: theme.colors.actionPrimary,
    },
    textContainer: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    title: {
      ...theme.typography.cardTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    subtitle: {
      ...theme.typography.footer,
      color: theme.colors.textMuted,
    },
    rightLabel: {
      ...theme.typography.footer,
      color: theme.colors.textMuted,
    },
    pressed: {
      backgroundColor: theme.colors.bgHover,
    },
  });
  return styles;
}
