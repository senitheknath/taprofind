import React from 'react';
import { Text } from 'react-native';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { act, fireEvent, render, renderHook, waitFor } from '@testing-library/react-native';
import RootLayout from '@/app/_layout';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { si } from '@/content/locales';
import { strings } from '@/content/strings';
import { usePreferencesStore } from '@/store/preferences';
import { colorTokens, fontFamilies } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

jest.mock('expo-font', () => ({
  useFonts: jest.fn(),
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('expo-router', () => {
  const ReactMod = jest.requireActual<typeof import('react')>('react');
  const { Text: RNText } = jest.requireActual<typeof import('react-native')>('react-native');
  function MockStack({ children }: { children?: React.ReactNode }) {
    return ReactMod.createElement(RNText, { testID: 'root-stack' }, 'STACK_READY', children);
  }
  function MockScreen() {
    return null;
  }
  function MockProtected({ children }: { children?: React.ReactNode }) {
    return children ?? null;
  }
  MockStack.Screen = MockScreen;
  MockStack.Protected = MockProtected;
  return { Stack: MockStack };
});
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/services/auth/AuthProvider', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => ({ user: null, guest: true, loading: false, setupError: null }),
}));
jest.mock('@/hooks/useProfileSync', () => ({ useProfileSync: jest.fn() }));
jest.mock('@/hooks/useContentSync', () => ({ useContentSync: () => ({ error: null, retry: jest.fn() }) }));

beforeEach(() => {
  jest.clearAllMocks();
  jest.useRealTimers();
  usePreferencesStore.setState({
    selectedLanguage: 'en',
    themeMode: 'light',
    textScaleIndex: 0,
    hasCompletedOnboarding: true,
    isGuestMode: true,
    hasHydrated: true,
    fontsAvailable: true,
  });
});

afterEach(() => {
  jest.useRealTimers();
});

it('hides the splash screen and renders navigation once fonts load successfully', async () => {
  jest.mocked(useFonts).mockReturnValue([true, null]);
  const screen = await render(<RootLayout />);

  await waitFor(() => expect(screen.getByTestId('root-stack')).toBeTruthy());
  expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
  expect(usePreferencesStore.getState().fontsAvailable).toBe(true);
  await screen.unmount();
});

it('recovers gracefully with system fallback fonts when font loading fails instead of staying blank', async () => {
  jest.mocked(useFonts).mockReturnValue([false, new Error('Network font failure')]);
  const screen = await render(<RootLayout />);

  await waitFor(() => expect(screen.getByTestId('root-stack')).toBeTruthy());
  expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
  expect(usePreferencesStore.getState().fontsAvailable).toBe(false);

  const themeHook = await renderHook(() => useTheme());
  expect(themeHook.result.current.fontFamilies.bodyRegular).not.toBe(fontFamilies.bodyRegular);
  await themeHook.unmount();
  await screen.unmount();
});

it('recovers from slow/stalled font loading after timeout and shows accessible progress while loading', async () => {
  jest.useFakeTimers();
  jest.mocked(useFonts).mockReturnValue([false, null]);

  const screen = await render(<RootLayout />);
  expect(screen.getByRole('progressbar')).toBeTruthy();
  expect(SplashScreen.hideAsync).not.toHaveBeenCalled();

  await act(async () => {
    jest.advanceTimersByTime(5100);
  });

  expect(screen.getByTestId('root-stack')).toBeTruthy();
  expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
  expect(usePreferencesStore.getState().fontsAvailable).toBe(false);
  await screen.unmount();
});

it('renders ErrorBoundary with dark theme palette and Sinhala copy and recovers on retry', async () => {
  const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  usePreferencesStore.setState({ themeMode: 'dark', selectedLanguage: 'si' });
  let shouldThrow = true;
  function FlakyChild() {
    if (shouldThrow) throw new Error('boom');
    return <Text>Recovered cleanly</Text>;
  }

  try {
    const screen = await render(
      <ErrorBoundary>
        <FlakyChild />
      </ErrorBoundary>,
    );

    const title = screen.getByText(si.common.errorTitle);
    expect(title.props.style).toEqual(expect.objectContaining({ color: colorTokens.dark.textPrimary }));
    expect(screen.getByText(si.common.errorMessage)).toBeTruthy();

    shouldThrow = false;
    await fireEvent.press(screen.getByRole('button', { name: si.common.retry }));
    expect(screen.getByText('Recovered cleanly')).toBeTruthy();

    usePreferencesStore.setState({ themeMode: 'light', selectedLanguage: 'en' });
    shouldThrow = true;
    await screen.rerender(
      <ErrorBoundary>
        <FlakyChild />
      </ErrorBoundary>,
    );
    const lightTitle = screen.getByText(strings.common.errorTitle);
    expect(lightTitle.props.style).toEqual(expect.objectContaining({ color: colorTokens.light.textPrimary }));
    await screen.unmount();
  } finally {
    errorSpy.mockRestore();
  }
});
