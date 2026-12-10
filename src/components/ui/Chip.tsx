import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { IconName } from '@/domain/types';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { Icon } from './Icon';

export type ChipTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger';

export interface ChipProps {
  label: string;
  selected?: boolean;
  variant?: 'filter' | 'soft' | 'popular';
  tone?: ChipTone;
  iconName?: IconName;
  dotTone?: 'primary' | 'neutral' | 'danger';
  count?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * Full-pill chip supporting flat white/ink filter states and pastel semantic pairs
 * (success, warning, danger, brand, neutral) with >=44px touch targets when interactive.
 */
export const Chip = React.memo(function Chip({
  label,
  selected = false,
  variant = 'filter',
  tone,
  iconName,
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
    scale.set(
      withTiming(theme.motion.pressScale, {
        duration: theme.motion.duration.press,
        easing: EASE_OUT,
      }),
    );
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
    tone === 'success'
      ? styles.successPill
      : tone === 'warning'
        ? styles.warningPill
        : tone === 'danger'
          ? styles.dangerPill
          : tone === 'brand'
            ? styles.softPill
            : tone === 'neutral'
              ? styles.popularPill
              : variant === 'popular'
                ? styles.popularPill
                : variant === 'soft'
                  ? styles.softPill
                  : selected
                    ? styles.selectedFilterPill
                    : styles.unselectedFilterPill;

  const textVariantStyle =
    tone === 'success'
      ? styles.successText
      : tone === 'warning'
        ? styles.warningText
        : tone === 'danger'
          ? styles.dangerText
          : tone === 'brand'
            ? styles.softText
            : tone === 'neutral'
              ? styles.popularText
              : variant === 'popular'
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

  const iconColor =
    selected && !tone && variant === 'filter'
      ? theme.colors.textOnPrimary
      : tone === 'brand' || variant === 'soft'
        ? theme.colors.actionPrimary
        : theme.colors.textPrimary;

  const pillContent = (
    <View style={[styles.pillBase, pillVariantStyle]}>
      {iconName ? <Icon name={iconName} size={theme.sizes.iconSm} color={iconColor} /> : null}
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
  );

  if (!onPress) {
    return <View testID={testID}>{pillContent}</View>;
  }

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
        {pillContent}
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
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm + theme.spacing.xxs,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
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
      backgroundColor: theme.colors.brand100,
    },
    popularPill: {
      backgroundColor: theme.colors.bgField,
    },
    successPill: {
      backgroundColor: theme.colors.semanticSuccessBg,
    },
    warningPill: {
      backgroundColor: theme.colors.semanticWarningBg,
    },
    dangerPill: {
      backgroundColor: theme.colors.semanticDangerBg,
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
      ...theme.typography.agency,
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
    },
    popularText: {
      color: theme.colors.textPrimary,
    },
    successText: {
      color: theme.colors.semanticSuccess,
    },
    warningText: {
      color: theme.colors.semanticWarning,
    },
    dangerText: {
      color: theme.colors.semanticDanger,
    },
    countChip: {
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgField,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xxs,
    },
    countChipSelected: {
      backgroundColor: theme.colors.bgHeroDarkSoft,
    },
    countText: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      fontVariant: ['tabular-nums'],
    },
    countTextSelected: {
      color: theme.colors.textOnDark,
    },
  });
  return styles;
}
