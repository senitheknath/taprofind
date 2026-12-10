import React, { useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

export type CardVariant = 'white' | 'dark' | 'brand' | 'surface' | 'inset' | 'floating';

export interface CardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  noPadding?: boolean;
  variant?: CardVariant;
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * Flat, high-contrast Apple-style card (24px radius, zero shadow on standard variants).
 * Variants: white/surface, dark (branded navy ink hero), brand (Taprofind #00629B highlight),
 * inset (subtle grey inner block), and floating (soft elevation for overlays).
 */
export const Card = React.memo(function Card({
  children,
  style,
  noPadding = false,
  variant = 'white',
  onPress,
  accessibilityLabel,
  testID,
}: CardProps) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const variantStyle =
    variant === 'dark'
      ? styles.dark
      : variant === 'brand'
        ? styles.brand
        : variant === 'inset'
          ? styles.inset
          : variant === 'floating'
            ? styles.floating
            : styles.surface;

  const content = (
    <View
      testID={onPress ? undefined : testID}
      style={[styles.base, variantStyle, noPadding ? styles.noPadding : styles.padded, style]}
    >
      {children}
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        testID={testID}
        onPress={() => {
          haptics.light();
          onPress();
        }}
        onPressIn={() => {
          if (!reducedMotion) {
            scale.set(
              withTiming(theme.motion.pressScale, {
                duration: theme.motion.duration.press,
                easing: EASE_OUT,
              }),
            );
          }
        }}
        onPressOut={() => {
          if (!reducedMotion) {
            scale.set(
              withTiming(1, {
                duration: theme.motion.duration.fast,
                easing: EASE_OUT,
              }),
            );
          }
        }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        {content}
      </Pressable>
    </Animated.View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    base: {
      borderRadius: theme.radius.xl,
      overflow: 'hidden',
    },
    surface: {
      backgroundColor: theme.colors.bgSurface,
    },
    dark: {
      backgroundColor: theme.colors.bgHeroDark,
    },
    brand: {
      backgroundColor: theme.colors.bgBrand,
    },
    inset: {
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.bgInset,
    },
    floating: {
      backgroundColor: theme.colors.bgElevated,
      ...theme.elevation.floating,
    },
    padded: {
      padding: theme.spacing.xl,
    },
    noPadding: {
      padding: 0,
    },
  });
  return styles;
}
