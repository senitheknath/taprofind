import React from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import WelcomeScreen from '@/app/(onboarding)/language';
import { si, ta } from '@/content/locales';
import { usePreferencesStore } from '@/store/preferences';

jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockEnterGuest = jest.fn();
let mockUser: { uid: string } | null = null;
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, replace: mockReplace }) }));
jest.mock('@/services/auth/AuthProvider', () => ({
  useAuth: () => ({ user: mockUser, enterGuestMode: mockEnterGuest }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockUser = null;
  usePreferencesStore.setState({ selectedLanguage: 'en', hasCompletedOnboarding: false });
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
});

afterEach(() => jest.restoreAllMocks());

it('switches and persists all three languages without navigating', async () => {
  const screen = await render(<WelcomeScreen />);
  await fireEvent.press(screen.getByRole('radio', { name: 'සිංහල' }));
  expect(screen.getByText(si.welcome.headline)).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'සිංහල' }).props.accessibilityState.checked).toBe(true);
  expect(usePreferencesStore.getState().selectedLanguage).toBe('si');
  await fireEvent.press(screen.getByRole('radio', { name: 'தமிழ்' }));
  expect(screen.getByText(ta.welcome.description)).toBeTruthy();
  expect(screen.getByRole('button', { name: ta.welcome.getStarted })).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: 'EN' }));
  expect(screen.getByText('Sri Lanka, simplified.')).toBeTruthy();
  expect(mockPush).not.toHaveBeenCalled();
  expect(mockReplace).not.toHaveBeenCalled();
});

it('starts the existing introduction without completing onboarding or creating a guest session', async () => {
  const screen = await render(<WelcomeScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Get started' }));
  expect(mockPush).toHaveBeenCalledWith('/(onboarding)/intro-1');
  expect(usePreferencesStore.getState().hasCompletedOnboarding).toBe(false);
  expect(mockEnterGuest).not.toHaveBeenCalled();
});

it('uses the existing guest authorization before entering the protected tabs', async () => {
  const screen = await render(<WelcomeScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Continue as guest' }));
  expect(mockEnterGuest).toHaveBeenCalledTimes(1);
  expect(usePreferencesStore.getState().hasCompletedOnboarding).toBe(true);
  expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
  expect(mockEnterGuest.mock.invocationCallOrder[0] ?? Infinity).toBeLessThan(
    mockReplace.mock.invocationCallOrder[0] ?? 0,
  );
});

it('preserves a signed-in account when continuing', async () => {
  mockUser = { uid: 'existing-citizen' };
  const screen = await render(<WelcomeScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Continue as guest' }));
  expect(mockEnterGuest).not.toHaveBeenCalled();
  expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
});

it('keeps navigation immediate and disables timed motion under reduced motion', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  const screen = await render(<WelcomeScreen />);
  await fireEvent.press(screen.getByRole('radio', { name: 'தமிழ்' }));
  await fireEvent.press(screen.getByRole('button', { name: ta.welcome.getStarted }));
  expect(mockPush).toHaveBeenCalledWith('/(onboarding)/intro-1');
  expect(timing.mock.calls.every(([, config]) => config.duration === 0)).toBe(true);
});
