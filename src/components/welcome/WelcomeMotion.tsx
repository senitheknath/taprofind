import React, { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export function useWelcomeReducedMotion() {
  const initialPreference = useReducedMotion();
  const [reduced, setReduced] = useState(initialPreference);
  useEffect(() => {
    let mounted = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (mounted) setReduced(value);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}

export function WelcomeReveal({
  children,
  delay = 0,
  duration = 500,
  kind = 'text',
  style,
}: {
  children: ReactNode;
  delay?: number;
  duration?: number;
  kind?: 'text' | 'logo' | 'background';
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useWelcomeReducedMotion();
  const [progress] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      progress.stopAnimation();
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      delay,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [delay, duration, progress, reduced]);
  const revealStyle = useMemo(
    () => ({
      opacity: progress,
      transform:
        kind === 'text'
          ? [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }]
          : [
              {
                scale: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [kind === 'logo' ? 0.92 : 1.035, 1],
                }),
              },
            ],
    }),
    [kind, progress],
  );
  return <Animated.View style={[style, revealStyle]}>{children}</Animated.View>;
}
