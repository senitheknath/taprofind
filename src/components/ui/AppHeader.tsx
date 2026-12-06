import React, { useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStrings } from '@/content/useStrings';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { Icon } from './Icon';

export interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  variant?: 'default' | 'large';
  hairline?: boolean;
  onBackPress?: () => void;
  onMenuPress?: () => void;
  rightSlot?: ReactNode;
  children?: ReactNode;
}

/**
 * Clean Apple iOS + Uber top header with large left-aligned title mode or
 * compact navigation chrome with soft circular back/menu controls.
 */
export const AppHeader = React.memo(function AppHeader({
  title,
  subtitle,
  eyebrow,
  variant = 'default',
  hairline = true,
  onBackPress,
  onMenuPress,
  rightSlot,
  children,
}: AppHeaderProps) {
  const theme = useTheme();
  const strings = useStrings();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const isLarge = variant === 'large';

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, hairline && styles.safeAreaHairline]}>
      <View style={styles.container}>
        {(onBackPress || onMenuPress || rightSlot || (!isLarge && (title || eyebrow || subtitle))) ? (
          <View style={styles.topRow}>
            {onBackPress ? (
              <Pressable
                onPress={() => {
                  haptics.selection();
                  onBackPress();
                }}
                accessibilityRole="button"
                accessibilityLabel={strings.common.backA11y}
                style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
              >
                <Icon name="ChevronLeft" size={theme.sizes.iconLg} color={theme.colors.textPrimary} />
              </Pressable>
            ) : onMenuPress ? (
              <Pressable
                onPress={() => {
                  haptics.selection();
                  onMenuPress();
                }}
                accessibilityRole="button"
                accessibilityLabel={strings.common.menuA11y}
                style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
              >
                <Icon name="Menu" size={theme.sizes.iconLg} color={theme.colors.textPrimary} />
              </Pressable>
            ) : null}

            <View style={styles.titleGroup}>
              {!isLarge && eyebrow ? (
                <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.eyebrow}>
                  {eyebrow}
                </Text>
              ) : null}
              {!isLarge && title ? (
                <Text accessibilityRole="header" numberOfLines={2} style={styles.title}>
                  {title}
                </Text>
              ) : null}
              {!isLarge && subtitle ? (
                <Text numberOfLines={2} style={styles.subtitle}>
                  {subtitle}
                </Text>
              ) : null}
            </View>

            {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
          </View>
        ) : null}

        {isLarge && title ? (
          <View style={styles.largeTitleBlock}>
            {eyebrow ? (
              <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.eyebrow}>
                {eyebrow}
              </Text>
            ) : null}
            <Text accessibilityRole="header" numberOfLines={2} style={styles.largeTitle}>
              {title}
            </Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        ) : null}

        {children}
      </View>
    </SafeAreaView>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    safeArea: {
      width: '100%',
      backgroundColor: theme.colors.bgSurface,
    },
    safeAreaHairline: {
      borderBottomWidth: theme.border.hairline,
      borderBottomColor: theme.colors.borderSubtle,
    },
    container: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.md,
      gap: theme.spacing.md,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    iconButton: {
      minWidth: theme.spacing.tapMin,
      minHeight: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgField,
      alignItems: 'center',
      justifyContent: 'center',
    },
    titleGroup: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    largeTitleBlock: {
      gap: theme.spacing.xxs,
    },
    eyebrow: {
      ...theme.typography.meta,
      color: theme.colors.textLink,
      fontFamily: theme.fontFamilies.headingSemiBold,
    },
    title: {
      ...theme.typography.screenTitle,
      color: theme.colors.textPrimary,
    },
    largeTitle: {
      ...theme.typography.largeTitle,
      color: theme.colors.textPrimary,
    },
    subtitle: {
      ...theme.typography.footer,
      color: theme.colors.textMuted,
    },
    rightSlot: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    pressed: {
      backgroundColor: theme.colors.bgHover,
    },
  });
  return styles;
}
