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

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'link' | 'danger';
  size?: 'md' | 'sm';
  fullWidth?: boolean;
  pill?: boolean;
  iconName?: IconName;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export const Button = React.memo(function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  fullWidth,
  pill = false,
  iconName,
  disabled = false,
  accessibilityLabel,
  testID,
}: ButtonProps) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const handlePressIn = () => {
    if (disabled || reducedMotion) return;
    scale.set(withTiming(theme.motion.pressScale, { duration: theme.motion.duration.press, easing: EASE_OUT }));
  };

  const handlePressOut = () => {
    if (reducedMotion) return;
    scale.set(withTiming(1, { duration: theme.motion.duration.fast, easing: EASE_OUT }));
  };

  const handlePress = () => {
    if (disabled) return;
    if (variant === 'danger') haptics.medium();
    else if (variant === 'primary') haptics.light();
    else haptics.selection();
    onPress();
  };

  const isLink = variant === 'link';
  const isSmall = size === 'sm';
  const isFullWidth = fullWidth ?? (!isLink && !isSmall);
  const containerVariant =
    variant === 'secondary'
      ? styles.secondaryButton
      : variant === 'danger'
        ? styles.dangerButton
        : isLink
          ? styles.linkButton
          : styles.primaryButton;

  const textVariant =
    variant === 'secondary'
      ? styles.secondaryText
      : variant === 'danger'
        ? styles.dangerText
        : isLink
          ? styles.linkText
          : styles.primaryText;

  const iconColor =
    variant === 'primary'
      ? theme.colors.textOnPrimary
      : variant === 'danger'
        ? theme.colors.semanticDanger
        : variant === 'link'
          ? theme.colors.textLink
          : theme.colors.textPrimary;

  return (
    <Animated.View
      style={[
        isLink ? styles.linkWrap : isFullWidth ? styles.fullWrap : styles.compactWrap,
        animatedStyle,
      ]}
    >
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled }}
        style={[
          styles.base,
          containerVariant,
          isFullWidth && styles.fullWidth,
          isSmall && styles.smallSize,
          pill && styles.pillRadius,
          disabled && styles.disabled,
        ]}
      >
        <View style={styles.contentRow}>
          {iconName ? <Icon name={iconName} size={theme.sizes.iconSm} color={iconColor} /> : null}
          <Text
            maxFontSizeMultiplier={1.3}
            numberOfLines={1}
            style={[styles.textBase, isSmall && styles.smallText, textVariant]}
          >
            {label}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    fullWrap: {
      width: '100%',
    },
    compactWrap: {
      alignSelf: 'flex-start',
      flexShrink: 0,
    },
    linkWrap: {
      alignSelf: 'center',
    },
    fullWidth: {
      width: '100%',
    },
    base: {
      minHeight: theme.spacing.tapMin,
      minWidth: theme.spacing.tapMin,
      borderRadius: theme.radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    smallSize: {
      paddingHorizontal: theme.spacing.md + 2,
      paddingVertical: theme.spacing.xs,
    },
    pillRadius: {
      borderRadius: theme.radius.pill,
    },
    contentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
    },
    primaryButton: {
      backgroundColor: theme.colors.actionPrimary,
    },
    secondaryButton: {
      backgroundColor: theme.colors.bgSurface,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderStrong,
    },
    dangerButton: {
      backgroundColor: theme.colors.semanticDangerBg,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.semanticDangerBorder,
    },
    linkButton: {
      backgroundColor: theme.colors.bgCanvas,
      paddingHorizontal: theme.spacing.sm,
    },
    textBase: {
      ...theme.typography.bodyMedium,
      fontFamily: theme.fontFamilies.headingSemiBold,
    },
    smallText: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
    },
    primaryText: {
      color: theme.colors.textOnPrimary,
    },
    secondaryText: {
      color: theme.colors.textPrimary,
    },
    dangerText: {
      color: theme.colors.semanticDanger,
    },
    linkText: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textLink,
    },
    disabled: {
      opacity: 0.45,
    },
  });
  return styles;
}
