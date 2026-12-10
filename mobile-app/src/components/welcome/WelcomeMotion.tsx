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
import { welcomeMotionTokens } from '@/theme/tokens';

const DECELERATION_CURVE = Easing.bezier(0.22, 1, 0.36, 1);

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
  duration = 550,
  kind = 'text',
  translateY = welcomeMotionTokens.title.translateY,
  style,
}: {
  children: ReactNode;
  delay?: number;
  duration?: number;
  kind?: 'text' | 'logo' | 'background';
  translateY?: number;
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
      easing: kind === 'background' ? Easing.out(Easing.cubic) : DECELERATION_CURVE,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [delay, duration, kind, progress, reduced]);

  const revealStyle = useMemo(() => {
    if (kind === 'text') {
      return {
        opacity: progress,
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [translateY, 0],
            }),
          },
        ],
      };
    }

    const initialScale =
      kind === 'logo'
        ? welcomeMotionTokens.logo.initialScale
        : welcomeMotionTokens.background.initialScale;

    return {
      opacity: progress,
      transform: [
        {
          scale: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [initialScale, 1],
          }),
        },
      ],
    };
  }, [kind, progress, translateY]);

  return <Animated.View style={style ? [style, revealStyle] : revealStyle}>{children}</Animated.View>;
}
