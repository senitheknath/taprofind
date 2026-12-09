import React, { useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStrings } from '@/content/useStrings';
import type { IconName } from '@/domain/types';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { Icon } from './Icon';

export interface LargeTitleHeaderProps {
  title: string;
  pillLabel?: string;
  pillIconName?: IconName;
  pillAccessibilityLabel?: string;
  onPressPill?: () => void;
  onBackPress?: () => void;
  onMenuPress?: () => void;
  rightSlot?: ReactNode;
  scrollY?: SharedValue<number>;
}

/**
 * Apple-style large left-aligned title bar (30px/500) on the soft grey app canvas
 * with a crisp white pill control on the right (e.g. language switcher or filter),
 * optional 44px round white back button, and smooth scroll-collapsed centered title.
 */
export const LargeTitleHeader = React.memo(function LargeTitleHeader({
  title,
  pillLabel,
  pillIconName,
  pillAccessibilityLabel,
  onPressPill,
  onBackPress,
  onMenuPress,
  rightSlot,
  scrollY,
}: LargeTitleHeaderProps) {
  const theme = useTheme();
  const strings = useStrings();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const compactTitleStyle = useAnimatedStyle(() => {
    if (!scrollY) return { opacity: 0 };
    const opacity = interpolate(scrollY.get(), [24, 52], [0, 1], Extrapolation.CLAMP);
    return { opacity };
  });

  const largeRowStyle = useAnimatedStyle(() => {
    if (!scrollY) return { opacity: 1 };
    const opacity = interpolate(scrollY.get(), [0, 36], [1, 0], Extrapolation.CLAMP);
    return { opacity };
  });

  const hasCompactNav = Boolean(onBackPress || onMenuPress || scrollY);

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      {hasCompactNav ? (
        <View style={styles.compactBar}>
          <View style={styles.compactSide}>
            {onBackPress ? (
              <Pressable
                onPress={() => {
                  haptics.selection();
                  onBackPress();
                }}
                accessibilityRole="button"
                accessibilityLabel={strings.common.backA11y}
                style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}
              >
                <Icon name="ChevronLeft" size={theme.sizes.iconMd} color={theme.colors.textPrimary} />
              </Pressable>
            ) : onMenuPress ? (
              <Pressable
                onPress={() => {
                  haptics.selection();
                  onMenuPress();
                }}
                accessibilityRole="button"
                accessibilityLabel={strings.common.menuA11y}
                style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}
              >
                <Icon name="Menu" size={theme.sizes.iconMd} color={theme.colors.textPrimary} />
              </Pressable>
            ) : null}
          </View>

          <Animated.View style={[styles.compactCenter, compactTitleStyle]} pointerEvents="none">
            <Text numberOfLines={1} style={styles.compactTitle}>
              {title}
            </Text>
          </Animated.View>

          <View style={[styles.compactSide, styles.compactSideEnd]}>
            {pillLabel && onPressPill ? (
              <Pressable
                onPress={() => {
                  haptics.selection();
                  onPressPill();
                }}
                accessibilityRole="button"
                accessibilityLabel={pillAccessibilityLabel ?? pillLabel}
                style={({ pressed }) => [styles.pillButton, pressed && styles.pressed]}
              >
                <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.pillText}>
                  {pillLabel}
                </Text>
                {pillIconName ? (
                  <Icon
                    name={pillIconName}
                    size={theme.sizes.iconSm}
                    color={theme.colors.textPrimary}
                  />
                ) : null}
              </Pressable>
            ) : (
              rightSlot ?? null
            )}
          </View>
        </View>
      ) : null}

      <Animated.View style={[styles.largeRow, largeRowStyle]}>
        <Text accessibilityRole="header" numberOfLines={2} style={styles.largeTitle}>
          {title}
        </Text>

        {!hasCompactNav && pillLabel && onPressPill ? (
          <Pressable
            onPress={() => {
              haptics.selection();
              onPressPill();
            }}
            accessibilityRole="button"
            accessibilityLabel={pillAccessibilityLabel ?? pillLabel}
            style={({ pressed }) => [styles.pillButton, pressed && styles.pressed]}
          >
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.pillText}>
              {pillLabel}
            </Text>
            {pillIconName ? (
              <Icon
                name={pillIconName}
                size={theme.sizes.iconSm}
                color={theme.colors.textPrimary}
              />
            ) : null}
          </Pressable>
        ) : !hasCompactNav && rightSlot ? (
          rightSlot
        ) : null}
      </Animated.View>
    </SafeAreaView>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    safeArea: {
      width: '100%',
      backgroundColor: theme.colors.bgCanvas,
    },
    compactBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
      minHeight: theme.spacing.tapMin + theme.spacing.xs,
      gap: theme.spacing.sm,
    },
    compactSide: {
      minWidth: theme.spacing.tapMin,
      flexDirection: 'row',
      alignItems: 'center',
    },
    compactSideEnd: {
      justifyContent: 'flex-end',
    },
    compactCenter: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    compactTitle: {
      ...theme.typography.cardTitle,
      color: theme.colors.textPrimary,
      textAlign: 'center',
    },
    roundButton: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgSurface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    largeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.sm,
      gap: theme.spacing.md,
    },
    largeTitle: {
      ...theme.typography.largeTitle,
      color: theme.colors.textPrimary,
      flex: 1,
    },
    pillButton: {
      minHeight: theme.spacing.tapMin,
      minWidth: theme.spacing.tapMin,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgSurface,
    },
    pillText: {
      ...theme.typography.agency,
      color: theme.colors.textPrimary,
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}
