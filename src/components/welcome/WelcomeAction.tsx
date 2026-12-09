import React, { useCallback, useMemo, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { welcomeMotionTokens, welcomeTokens as tokens } from '@/theme/tokens';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { useWelcomeReducedMotion } from './WelcomeMotion';

const PRESS_EASING = Easing.out(Easing.quad);

function GoogleMark() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        fill={tokens.googleBlue}
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <Path
        fill={tokens.googleGreen}
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <Path
        fill={tokens.googleYellow}
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <Path
        fill={tokens.googleRed}
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </Svg>
  );
}

export function WelcomeAction({
  label,
  onPress,
  secondary = false,
  variant,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  variant?: 'primary' | 'google' | 'secondary';
  disabled?: boolean;
}) {
  const resolvedVariant = variant ?? (secondary ? 'secondary' : 'primary');
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const reduced = useWelcomeReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const [arrowShift] = useState(() => new Animated.Value(0));
  const [focused, setFocused] = useState(false);

  const scaleStyle = useMemo(() => ({ transform: [{ scale }] }), [scale]);
  const arrowStyle = useMemo(() => ({ transform: [{ translateX: arrowShift }] }), [arrowShift]);

  const animatePressState = useCallback(
    (pressed: boolean) => {
      if (reduced || resolvedVariant === 'secondary' || disabled) return;
      const useNativeDriver = Platform.OS !== 'web';
      const animations = [
        Animated.timing(scale, {
          toValue: pressed ? welcomeMotionTokens.press.scale : 1,
          duration: welcomeMotionTokens.press.duration,
          easing: PRESS_EASING,
          useNativeDriver,
        }),
      ];
      if (resolvedVariant === 'primary') {
        animations.push(
          Animated.timing(arrowShift, {
            toValue: pressed ? welcomeMotionTokens.press.arrowShiftX : 0,
            duration: welcomeMotionTokens.press.duration,
            easing: PRESS_EASING,
            useNativeDriver,
          }),
        );
      }
      Animated.parallel(animations).start();
    },
    [arrowShift, disabled, reduced, resolvedVariant, scale],
  );

  const handlePress = useCallback(() => {
    if (disabled) return;
    if (resolvedVariant === 'secondary') {
      haptics.selection();
    } else {
      haptics.light();
    }
    onPress();
  }, [disabled, onPress, resolvedVariant]);

  if (resolvedVariant === 'secondary') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onPress={handlePress}
        style={({ pressed }) => [
          styles.secondaryButton,
          focused && styles.focused,
          pressed && styles.secondaryPressed,
          disabled && styles.disabled,
        ]}
      >
        <Text maxFontSizeMultiplier={1.35} style={styles.secondaryLabel}>
          {label}
        </Text>
      </Pressable>
    );
  }

  if (resolvedVariant === 'google') {
    return (
      <Animated.View style={scaleStyle}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            animatePressState(false);
          }}
          onPressIn={() => animatePressState(true)}
          onPressOut={() => animatePressState(false)}
          onPress={handlePress}
          style={({ pressed }) => [
            styles.googleButton,
            pressed && styles.googlePressed,
            focused && styles.focused,
            disabled && styles.disabled,
          ]}
        >
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <GoogleMark />
          </View>
          <Text maxFontSizeMultiplier={1.3} style={styles.googleLabel}>
            {label}
          </Text>
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={scaleStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          animatePressState(false);
        }}
        onPressIn={() => animatePressState(true)}
        onPressOut={() => animatePressState(false)}
        onPress={handlePress}
        style={({ pressed }) => [
          styles.primaryButton,
          pressed && styles.primaryPressed,
          focused && styles.focused,
          disabled && styles.disabled,
        ]}
      >
        <View style={styles.iconSlot} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
        <Text maxFontSizeMultiplier={1.3} style={styles.primaryLabel}>
          {label}
        </Text>
        <Animated.View
          style={[styles.iconSlot, arrowStyle]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <ArrowRight size={20} strokeWidth={2} color={tokens.darkNavy} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    primaryButton: {
      height: 58,
      width: '100%',
      paddingHorizontal: 22,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: tokens.transparent,
      backgroundColor: tokens.white,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      shadowColor: tokens.logoShadow,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.22,
      shadowRadius: 20,
      elevation: 6,
    },
    primaryPressed: {
      backgroundColor: tokens.pressHighlight,
    },
    primaryLabel: {
      fontFamily: theme.fontFamilies.headingSemiBold,
      fontSize: 16.5,
      lineHeight: 26,
      letterSpacing: -0.1,
      color: tokens.darkNavy,
      textAlign: 'center',
      flex: 1,
    },
    googleButton: {
      height: 58,
      width: '100%',
      paddingHorizontal: 22,
      borderRadius: 18,
      borderWidth: 1.5,
      borderColor: tokens.googleButtonBorder,
      backgroundColor: tokens.googleButtonBg,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
    },
    googlePressed: {
      backgroundColor: tokens.googleButtonPressed,
    },
    googleLabel: {
      fontFamily: theme.fontFamilies.headingSemiBold,
      fontSize: 16.5,
      lineHeight: 26,
      letterSpacing: -0.1,
      color: tokens.white,
      textAlign: 'center',
    },
    iconSlot: {
      width: 24,
      alignItems: 'flex-end',
      justifyContent: 'center',
    },
    secondaryButton: {
      minHeight: 48,
      alignSelf: 'center',
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 14,
      borderWidth: 2,
      borderColor: tokens.transparent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryPressed: {
      opacity: 0.72,
    },
    secondaryLabel: {
      ...theme.typography.bodyMedium,
      fontSize: 15,
      lineHeight: 22,
      color: tokens.secondaryText,
      textAlign: 'center',
      letterSpacing: 0.1,
    },
    focused: {
      borderColor: tokens.focusRing,
    },
    disabled: {
      opacity: 0.6,
    },
  });
  return styles;
}
