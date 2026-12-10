jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(async () => undefined),
  impactAsync: jest.fn(async () => undefined),
  notificationAsync: jest.fn(async () => undefined),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(async () => true),
  hideAsync: jest.fn(async () => undefined),
  hide: jest.fn(),
  setOptions: jest.fn(),
}));

jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn: (...args: unknown[]) => unknown, ...args: unknown[]) => fn(...args),
}));

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { View, Text } = require('react-native');
  return {
    __esModule: true,
    default: {
      View,
      Text,
      createAnimatedComponent: (Comp: React.ComponentType) => Comp,
    },
    useSharedValue: (init: unknown) => {
      let current = init;
      return {
        get: () => current,
        set: (next: unknown) => {
          current = typeof next === 'function' ? next(current) : next;
        },
      };
    },
    useAnimatedStyle: (fn: () => Record<string, unknown>) => fn(),
    useReducedMotion: () => true,
    withTiming: (val: unknown) => val,
    withSpring: (val: unknown) => val,
    withDelay: (_d: number, val: unknown) => val,
    withRepeat: (val: unknown) => val,
    withSequence: (...vals: unknown[]) => vals[vals.length - 1],
    Easing: {
      linear: (t: number) => t,
      bezier: () => (t: number) => t,
    },
    FadeIn: { duration: () => undefined },
    FadeInDown: { delay: () => ({ duration: () => undefined }), duration: () => undefined },
  };
});

jest.mock('react-native-gesture-handler', () => {
  const { View } = require('react-native');
  const chainable = {
    activeOffsetX: () => chainable,
    minDistance: () => chainable,
    onStart: () => chainable,
    onUpdate: () => chainable,
    onEnd: () => chainable,
  };
  return {
    GestureHandlerRootView: View,
    GestureDetector: ({ children }: { children: React.ReactNode }) => children,
    Gesture: { Pan: () => chainable },
  };
});
