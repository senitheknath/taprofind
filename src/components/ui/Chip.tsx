import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

export interface ChipProps {
  label: string;
  selected?: boolean;
  variant?: 'filter' | 'soft' | 'popular';
  dotTone?: 'primary' | 'neutral' | 'danger';
  count?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export const Chip = React.memo(function Chip({
  label,
  selected = false,
  variant = 'filter',
  dotTone,
  count,
  onPress,
  accessibilityLabel,
  testID,
}: ChipProps) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const handlePressIn = () => {
    if (!onPress || reducedMotion) return;
    scale.set(withTiming(theme.motion.pressScale, { duration: theme.motion.duration.press, easing: EASE_OUT }));
  };

  const handlePressOut = () => {
    if (reducedMotion) return;
    scale.set(withTiming(1, { duration: theme.motion.duration.fast, easing: EASE_OUT }));
  };

  const handlePress = () => {
    if (!onPress) return;
    haptics.selection();
    onPress();
  };

  const pillVariantStyle =
    variant === 'popular'
      ? styles.popularPill
      : variant === 'soft'
        ? styles.softPill
        : selected
          ? styles.selectedFilterPill
          : styles.unselectedFilterPill;

  const textVariantStyle =
    variant === 'popular'
      ? styles.popularText
      : variant === 'soft'
        ? styles.softText
        : selected
          ? styles.selectedFilterText
          : styles.unselectedFilterText;

  const dotStyle =
    dotTone === 'danger'
      ? styles.dotDanger
      : dotTone === 'primary'
        ? styles.dotPrimary
        : styles.dotNeutral;

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ selected }}
        style={styles.touchTarget}
      >
        <View style={[styles.pillBase, pillVariantStyle]}>
          {dotTone ? <View style={[styles.dot, dotStyle]} /> : null}
          <Text maxFontSizeMultiplier={1.25} numberOfLines={1} style={[styles.labelBase, textVariantStyle]}>
            {label}
          </Text>
          {typeof count === 'number' ? (
            <View style={[styles.countChip, selected && styles.countChipSelected]}>
              <Text
                maxFontSizeMultiplier={1.2}
                style={[styles.countText, selected && styles.countTextSelected]}
              >
                {count}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    touchTarget: {
      minHeight: theme.spacing.tapMin,
      minWidth: theme.spacing.tapMin,
      justifyContent: 'center',
    },
    pillBase: {
      flexDirection: 'row',
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderWidth: theme.border.hairline,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
    },
    selectedFilterPill: {
      backgroundColor: theme.colors.actionPrimary,
      borderColor: theme.colors.actionPrimary,
    },
    unselectedFilterPill: {
      backgroundColor: theme.colors.bgSurface,
      borderColor: theme.colors.borderSubtle,
    },
    softPill: {
      backgroundColor: theme.colors.actionPrimarySoft,
      borderColor: theme.colors.borderAccent,
    },
    popularPill: {
      backgroundColor: theme.colors.bgField,
      borderColor: theme.colors.borderSubtle,
    },
    dot: {
      width: theme.sizes.dotSm,
      height: theme.sizes.dotSm,
      borderRadius: theme.radius.pill,
    },
    dotPrimary: {
      backgroundColor: theme.colors.actionPrimary,
    },
    dotNeutral: {
      backgroundColor: theme.colors.textMuted,
    },
    dotDanger: {
      backgroundColor: theme.colors.semanticDanger,
    },
    labelBase: {
      ...theme.typography.footer,
      fontFamily: theme.fontFamilies.bodyMedium,
    },
    selectedFilterText: {
      color: theme.colors.textOnPrimary,
      fontFamily: theme.fontFamilies.headingSemiBold,
    },
    unselectedFilterText: {
      color: theme.colors.textPrimary,
    },
    softText: {
      color: theme.colors.textLink,
      fontFamily: theme.fontFamilies.bodyMedium,
    },
    popularText: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fontFamilies.bodyMedium,
    },
    countChip: {
      borderRadius: theme.radius.xs,
      backgroundColor: theme.colors.bgField,
      paddingHorizontal: theme.spacing.xs,
      paddingVertical: theme.spacing.xxs,
    },
    countChipSelected: {
      backgroundColor: theme.colors.brandBlueTint12,
    },
    countText: {
      ...theme.typography.meta,
      color: theme.colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    countTextSelected: {
      color: theme.colors.textOnPrimary,
    },
  });
  return styles;
}
