import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { EmergencyNumber } from '@/domain/types';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { Icon } from './Icon';

export interface EmergencyTileProps {
  item: EmergencyNumber;
  onPress: () => void;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * Taprofind Emergency Tile:
 * - police: Standard Red accent border/tint (critical)
 * - ambulance & disaster: Taprofind blue / Black hairline surfaces (no random greens/oranges)
 */
export const EmergencyTile = React.memo(function EmergencyTile({
  item,
  onPress,
}: EmergencyTileProps) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const isPolice = item.variant === 'police';
  const isAmbulance = item.variant === 'ambulance';

  const containerStyle = isPolice
    ? styles.policeTile
    : isAmbulance
      ? styles.ambulanceTile
      : styles.disasterTile;

  const iconColor = isPolice ? theme.colors.semanticDanger : theme.colors.actionPrimary;
  const numberColor = isPolice ? styles.policeNumber : styles.defaultNumber;

  return (
    <Animated.View style={[styles.flexTile, animatedStyle]}>
      <Pressable
        onPress={() => {
          haptics.medium();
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
            scale.set(withTiming(1, { duration: theme.motion.duration.fast, easing: EASE_OUT }));
          }
        }}
        accessibilityRole="button"
        accessibilityLabel={`${item.number} ${item.label}`}
        style={[styles.tile, containerStyle]}
      >
        <View style={[styles.iconBadge, isPolice ? styles.policeBadge : styles.blueBadge]}>
          <Icon name={item.iconName} size={theme.sizes.iconMd} color={iconColor} />
        </View>
        <Text maxFontSizeMultiplier={1.25} style={[styles.number, numberColor]}>
          {item.number}
        </Text>
        <Text maxFontSizeMultiplier={1.25} numberOfLines={1} style={styles.label}>
          {item.label}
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
      minHeight: theme.sizes.emergencyMinHeight,
      minWidth: theme.spacing.tapMin,
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.hairline,
      paddingVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.sm,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
    },
    ambulanceTile: {
      backgroundColor: theme.colors.brandBlueTint6,
      borderColor: theme.colors.borderAccent,
    },
    disasterTile: {
      backgroundColor: theme.colors.bgSurface,
      borderColor: theme.colors.borderSubtle,
    },
    policeTile: {
      backgroundColor: theme.colors.semanticDangerBg,
      borderColor: theme.colors.semanticDangerBorder,
    },
    iconBadge: {
      width: theme.sizes.iconBox,
      height: theme.sizes.iconBox,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    blueBadge: {
      backgroundColor: theme.colors.brandBlueTint9,
    },
    policeBadge: {
      backgroundColor: theme.colors.bgSurface,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.semanticDangerBorder,
    },
    number: {
      ...theme.typography.screenTitle,
      fontVariant: ['tabular-nums'],
    },
    defaultNumber: {
      color: theme.colors.textLink,
    },
    policeNumber: {
      color: theme.colors.semanticDanger,
    },
    label: {
      ...theme.typography.meta,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
  });
  return styles;
}
