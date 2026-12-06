import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Icon } from '@/components/ui/Icon';
import { useStrings } from '@/content/useStrings';
import type { Category } from '@/domain/types';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

export interface CategoryTileProps {
  category: Category;
  onPress: (category: Category) => void;
  compact?: boolean;
  showBadge?: boolean;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * Uber Services style rounded tile: soft field surface, crisp white icon medallion,
 * optional Taprofind blue top badge pill on featured categories, and clean concise label.
 */
export const CategoryTile = React.memo(function CategoryTile({
  category,
  onPress,
  compact = false,
  showBadge = false,
}: CategoryTileProps) {
  const theme = useTheme();
  const strings = useStrings();
  const reducedMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const badgeText = showBadge && category.featured ? strings.categories.popularBadge : undefined;

  return (
    <Animated.View style={[styles.flexTile, animatedStyle]}>
      <Pressable
        onPress={() => {
          haptics.selection();
          onPress(category);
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
            scale.set(withTiming(1, { duration: theme.motion.duration.fast, easing: EASE_OUT }));
          }
        }}
        accessibilityRole="button"
        accessibilityLabel={category.name}
        style={({ pressed }) => [
          styles.tile,
          compact ? styles.compactTile : styles.fullTile,
          pressed && styles.pressed,
        ]}
      >
        {badgeText ? (
          <View style={styles.badgePill}>
            <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={styles.badgeText}>
              {badgeText}
            </Text>
          </View>
        ) : null}
        <View style={styles.iconBox}>
          <Icon name={category.iconName} size={theme.sizes.iconLg} color={theme.colors.actionPrimary} />
        </View>
        <Text maxFontSizeMultiplier={1.25} numberOfLines={2} style={styles.label}>
          {category.name}
        </Text>
      </Pressable>
    </Animated.View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    flexTile: {
      flex: 1,
    },
    tile: {
      minWidth: theme.spacing.tapMin,
      backgroundColor: theme.colors.bgField,
      borderRadius: theme.radius.lg,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xs,
      gap: theme.spacing.sm,
      position: 'relative',
    },
    compactTile: {
      minHeight: theme.sizes.tileMinHeight,
      paddingVertical: theme.spacing.md,
    },
    fullTile: {
      minHeight: theme.sizes.tileMinHeight + theme.spacing.lg,
      paddingVertical: theme.spacing.lg,
    },
    badgePill: {
      backgroundColor: theme.colors.actionPrimary,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xxs,
      marginBottom: theme.spacing.xxs,
    },
    badgeText: {
      ...theme.typography.meta,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textOnPrimary,
    },
    iconBox: {
      width: theme.sizes.iconBoxLg,
      height: theme.sizes.iconBoxLg,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.bgSurface,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: {
      ...theme.typography.meta,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
      textAlign: 'center',
    },
    pressed: {
      backgroundColor: theme.colors.bgHover,
    },
  });
  return styles;
}
