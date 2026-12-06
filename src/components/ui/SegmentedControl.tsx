import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  selectedValue: T;
  onSelect: (value: T) => void;
  disabled?: boolean;
}

/**
 * Beautiful UI pill-track segmented control with a Reanimated gliding Taprofind blue active capsule.
 */
export function SegmentedControl<T extends string>({
  options,
  selectedValue,
  onSelect,
  disabled = false,
}: SegmentedControlProps<T>) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [trackWidth, setTrackWidth] = useState(0);

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === selectedValue),
  );
  const count = Math.max(1, options.length);
  const innerWidth = Math.max(0, trackWidth - theme.spacing.xs * 2);
  const segmentWidth = innerWidth / count;

  const translateX = useSharedValue(0);

  useEffect(() => {
    const target = selectedIndex * segmentWidth;
    if (reducedMotion || segmentWidth === 0) {
      translateX.set(target);
      return;
    }
    translateX.set(withSpring(target, theme.motion.spring.snappy));
  }, [selectedIndex, segmentWidth, reducedMotion, translateX, theme.motion.spring.snappy]);

  const indicatorStyle = useAnimatedStyle(() => ({
    width: segmentWidth,
    transform: [{ translateX: translateX.get() }],
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    setTrackWidth(event.nativeEvent.layout.width);
  };

  return (
    <View style={styles.track} onLayout={handleLayout} accessibilityRole="tablist">
      {segmentWidth > 0 ? (
        <Animated.View pointerEvents="none" style={[styles.glidingPill, indicatorStyle]} />
      ) : null}
      {options.map((option) => {
        const isSelected = option.value === selectedValue;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              if (!disabled && !isSelected) {
                haptics.selection();
                onSelect(option.value);
              }
            }}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: isSelected, disabled }}
            disabled={disabled}
            style={styles.segment}
          >
            <Text
              maxFontSizeMultiplier={1.25}
              numberOfLines={1}
              style={[
                styles.label,
                option.value === 'si'
                  ? styles.sinhalaLabel
                  : option.value === 'ta'
                    ? styles.tamilLabel
                    : styles.defaultLabel,
                isSelected ? styles.selectedLabel : styles.unselectedLabel,
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    track: {
      position: 'relative',
      flexDirection: 'row',
      backgroundColor: theme.colors.bgField,
      borderRadius: theme.radius.pill,
      padding: theme.spacing.xs,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
    },
    glidingPill: {
      position: 'absolute',
      top: theme.spacing.xs,
      bottom: theme.spacing.xs,
      left: theme.spacing.xs,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
    },
    segment: {
      flex: 1,
      minHeight: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.sm,
    },
    label: {
      fontSize: theme.typography.agency.fontSize,
      lineHeight: theme.typography.agency.lineHeight,
    },
    defaultLabel: {
      fontFamily: theme.fontFamilies.headingSemiBold,
    },
    sinhalaLabel: {
      fontFamily: theme.fontFamilies.sinhalaSemiBold,
      lineHeight: theme.typography.sinhalaBody.lineHeight,
    },
    tamilLabel: {
      fontFamily: theme.fontFamilies.tamilSemiBold,
      lineHeight: theme.typography.tamilBody.lineHeight,
    },
    selectedLabel: {
      color: theme.colors.textOnPrimary,
    },
    unselectedLabel: {
      color: theme.colors.textSecondary,
    },
  });
  return styles;
}
