import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useTheme, type Theme } from '@/theme/useTheme';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | 'pill';
  style?: StyleProp<ViewStyle>;
}

/**
 * Restrained subtle grey skeleton loader that respects reduced-motion preferences.
 */
export const Skeleton = React.memo(function Skeleton({
  width = '100%',
  height = 16,
  rounded = 'md',
  style,
}: SkeletonProps) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) {
      opacity.set(1);
      return;
    }
    opacity.set(withRepeat(withTiming(0.55, { duration: 900 }), -1, true));
  }, [reducedMotion, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
  }));

  const radiusStyle =
    rounded === 'pill'
      ? styles.radiusPill
      : rounded === 'xl'
        ? styles.radiusXl
        : rounded === 'lg'
          ? styles.radiusLg
          : rounded === 'sm'
            ? styles.radiusSm
            : styles.radiusMd;

  const dimensions = useMemo(() => ({ width, height }), [width, height]);

  return (
    <View style={[styles.wrap, dimensions, style]} accessibilityElementsHidden>
      <Animated.View style={[styles.block, radiusStyle, animatedStyle]} />
    </View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    wrap: {
      overflow: 'hidden',
    },
    block: {
      flex: 1,
      backgroundColor: theme.colors.bgField,
    },
    radiusSm: {
      borderRadius: theme.radius.sm,
    },
    radiusMd: {
      borderRadius: theme.radius.md,
    },
    radiusLg: {
      borderRadius: theme.radius.lg,
    },
    radiusXl: {
      borderRadius: theme.radius.xl,
    },
    radiusPill: {
      borderRadius: theme.radius.pill,
    },
  });
  return styles;
}
