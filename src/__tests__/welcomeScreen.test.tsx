import React from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import * as Reanimated from 'react-native-reanimated';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import IntroStepOneScreen from '@/app/(onboarding)/intro-1';
import LanguageSelectScreen from '@/app/(onboarding)/language';
import WelcomeScreen from '@/app/(onboarding)/welcome';
import { strings } from '@/content/strings';
import { usePreferencesStore } from '@/store/preferences';

jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockEnterGuest = jest.fn();
const mockLogin = jest.fn<Promise<void>, []>();
let mockUser: { uid: string } | null = null;
let mockSetupError: string | null = null;
let mockInitialReducedMotion = true;

jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, replace: mockReplace }) }));
jest.mock('@/services/auth/AuthProvider', () => ({
  useAuth: () => ({
    user: mockUser,
    setupError: mockSetupError,
    login: mockLogin,
    enterGuestMode: mockEnterGuest,
  }),
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockUser = null;
  mockSetupError = null;
  mockLogin.mockResolvedValue(undefined);
  mockInitialReducedMotion = true;
  usePreferencesStore.setState({ selectedLanguage: 'en', hasCompletedOnboarding: false });
  jest.spyOn(Reanimated, 'useReducedMotion').mockImplementation(() => mockInitialReducedMotion);
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
});

afterEach(() => jest.restoreAllMocks());

it('flows from Language Selection to Intro Steps without the removed multilingual name line', async () => {
  const languageScreen = await render(<LanguageSelectScreen />);
  expect(languageScreen.getByRole('image', { name: 'Taprofind multilingual logo' })).toBeTruthy();
  expect(languageScreen.queryByText(/ටැප්‍රොෆයින්ඩ්|டாப்ரோஃபைண்ட்/)).toBeNull();
  await fireEvent.press(languageScreen.getByRole('radio', { name: 'සිංහල (Sinhala)' }));
  expect(usePreferencesStore.getState().selectedLanguage).toBe('si');
  await fireEvent.press(languageScreen.getByRole('button', { name: 'ඉදිරියට' }));
  expect(mockPush).toHaveBeenCalledWith('/(onboarding)/intro-1');
});

it('flows from the three-card Intro Steps screen to the unified Welcome / Login screen', async () => {
  const introScreen = await render(<IntroStepOneScreen />);
  expect(introScreen.getByRole('header', { name: 'Get started with Taprofind' })).toBeTruthy();
  expect(introScreen.getByText('Search')).toBeTruthy();
  expect(introScreen.getByText('Prepare')).toBeTruthy();
  expect(introScreen.getByText('Complete')).toBeTruthy();
  await fireEvent.press(introScreen.getByRole('button', { name: 'Continue' }));
  expect(mockPush).toHaveBeenCalledWith('/(onboarding)/welcome');
});

it('renders Get started and Login with Google without Continue as guest on the welcome screen', async () => {
  const screen = await render(<WelcomeScreen />);

  expect(screen.getByRole('image', { name: 'Taprofind multilingual logo' })).toBeTruthy();
  expect(screen.getByRole('header', { name: 'Taprofind' })).toBeTruthy();
  expect(screen.getByText('Find information. Access services.\nAll in one place.')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Get started' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Login with Google' })).toBeTruthy();

  expect(screen.queryByRole('button', { name: 'Continue as guest' })).toBeNull();
  expect(screen.queryByText('Sri Lanka, simplified.')).toBeNull();
  expect(screen.queryByText('Your gateway to public services.')).toBeNull();
  expect(screen.queryByRole('radio')).toBeNull();
});

it('triggers Google sign-in directly on the welcome screen and reports failure gracefully', async () => {
  mockLogin.mockRejectedValueOnce(new Error('cancelled'));
  const screen = await render(<WelcomeScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Login with Google' }));

  await waitFor(() => expect(mockLogin).toHaveBeenCalledTimes(1));
  expect(await screen.findByText(strings.auth.loginError)).toBeTruthy();
  expect(mockReplace).not.toHaveBeenCalled();
});

it('enters guest mode before navigating to tabs when pressing Get started while signed out', async () => {
  const screen = await render(<WelcomeScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Get started' }));

  expect(mockEnterGuest).toHaveBeenCalledTimes(1);
  expect(usePreferencesStore.getState().hasCompletedOnboarding).toBe(true);
  expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
  expect(mockEnterGuest.mock.invocationCallOrder[0] ?? Infinity).toBeLessThan(
    mockReplace.mock.invocationCallOrder[0] ?? 0,
  );
});

it('preserves a signed-in account when pressing Get started', async () => {
  mockUser = { uid: 'existing-citizen' };
  const screen = await render(<WelcomeScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Get started' }));

  expect(mockEnterGuest).not.toHaveBeenCalled();
  expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
});

it('respects reduced motion while keeping navigation responsive', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  const screen = await render(<WelcomeScreen />);
  const primary = screen.getByRole('button', { name: 'Get started' });

  await fireEvent(primary, 'pressIn');
  await fireEvent(primary, 'pressOut');
  await fireEvent.press(primary);

  expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
  expect(timing).not.toHaveBeenCalled();
});

it('orchestrates the full entrance sequence within 1400ms and animates press feedback when motion is enabled', async () => {
  mockInitialReducedMotion = false;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  const timing = jest.spyOn(Animated, 'timing');

  const screen = await render(<WelcomeScreen />);
  const entranceCalls = timing.mock.calls.map(([, config]) => ({
    delay: config.delay ?? 0,
    duration: config.duration ?? 0,
  }));

  expect(entranceCalls.length).toBeGreaterThanOrEqual(6);
  const maxFinishMs = Math.max(...entranceCalls.map((c) => c.delay + c.duration));
  expect(maxFinishMs).toBeLessThanOrEqual(1400);

  timing.mockClear();
  const primary = screen.getByRole('button', { name: 'Get started' });
  await fireEvent(primary, 'pressIn');
  expect(timing).toHaveBeenCalledTimes(2);
});
