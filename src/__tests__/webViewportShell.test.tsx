import React from 'react';
import { Dimensions, StyleSheet, Text } from 'react-native';
import { render, renderHook } from '@testing-library/react-native';
import {
  useViewportDimensions as useNativeViewportDimensions,
  WebViewportShell as NativeWebViewportShell,
} from '@/components/ui/WebViewportShell';
import {
  useViewportDimensions as useWebViewportDimensions,
  WEB_APP_MAX_HEIGHT,
  WEB_APP_MAX_WIDTH,
  WebViewportShell as WebOnlyViewportShell,
} from '@/components/ui/WebViewportShell.web';
import { usePreferencesStore } from '@/store/preferences';

const INITIAL_WINDOW = Dimensions.get('window');
const INITIAL_SCREEN = Dimensions.get('screen');

function setMockWindow(width: number, height: number, scale = 1, fontScale = 1) {
  const dims = { width, height, scale, fontScale };
  Dimensions.set({ window: dims, screen: dims });
}

beforeEach(() => {
  jest.restoreAllMocks();
  Dimensions.set({ window: INITIAL_WINDOW, screen: INITIAL_SCREEN });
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
  Dimensions.set({ window: INITIAL_WINDOW, screen: INITIAL_SCREEN });
});

describe('WebViewportShell native (Android/iOS)', () => {
  it('acts as a transparent pass-through without wrapping views or altering dimensions', async () => {
    setMockWindow(412, 915, 2.6, 1);

    const screen = await render(
      <NativeWebViewportShell>
        <Text testID="native-child">Android Content</Text>
      </NativeWebViewportShell>,
    );

    expect(screen.getByTestId('native-child')).toBeTruthy();
    expect(screen.queryByTestId('web-viewport-backdrop')).toBeNull();
    expect(screen.queryByTestId('web-viewport-frame')).toBeNull();
    expect(screen.queryByTestId('web-viewport-mobile')).toBeNull();

    const hook = await renderHook(() => useNativeViewportDimensions());
    expect(hook.result.current).toEqual({
      width: 412,
      height: 915,
      scale: 2.6,
      fontScale: 1,
    });

    await hook.unmount();
    await screen.unmount();
  });

  it('preserves full tablet width on native Android/iOS devices', async () => {
    setMockWindow(820, 1180, 2, 1);

    const hook = await renderHook(() => useNativeViewportDimensions());
    expect(hook.result.current.width).toBe(820);
    expect(hook.result.current.height).toBe(1180);
    await hook.unmount();
  });
});

describe('WebViewportShell.web (Web desktop & mobile)', () => {
  it('renders full-bleed without desktop framing on mobile browser widths', async () => {
    setMockWindow(390, 844, 3, 1);

    const screen = await render(
      <WebOnlyViewportShell>
        <Text testID="mobile-web-child">Mobile Web</Text>
      </WebOnlyViewportShell>,
    );

    expect(screen.getByTestId('web-viewport-mobile')).toBeTruthy();
    expect(screen.queryByTestId('web-viewport-frame')).toBeNull();

    const hook = await renderHook(() => useWebViewportDimensions());
    expect(hook.result.current.width).toBe(390);
    expect(hook.result.current.height).toBe(844);

    await hook.unmount();
    await screen.unmount();
  });

  it('frames standard laptop viewports (1366x768) into a centered 460px column using full height', async () => {
    setMockWindow(1366, 768, 1, 1);

    const screen = await render(
      <WebOnlyViewportShell>
        <Text testID="laptop-web-child">Laptop Web</Text>
      </WebOnlyViewportShell>,
    );

    const frame = screen.getByTestId('web-viewport-frame');
    const frameStyle = StyleSheet.flatten(frame.props.style);
    expect(frameStyle.maxWidth).toBe(WEB_APP_MAX_WIDTH);
    expect(frameStyle.maxHeight).toBeUndefined();
    expect(frameStyle.overflow).toBe('hidden');

    const hook = await renderHook(() => useWebViewportDimensions());
    expect(hook.result.current.width).toBe(WEB_APP_MAX_WIDTH);
    expect(hook.result.current.height).toBe(768);

    await hook.unmount();
    await screen.unmount();
  });

  it('frames tall desktop monitors (1920x1080) with maxWidth 460 and maxHeight 900 to preserve portrait aspect ratio', async () => {
    setMockWindow(1920, 1080, 1, 1);

    const screen = await render(
      <WebOnlyViewportShell>
        <Text testID="desktop-web-child">Desktop Web</Text>
      </WebOnlyViewportShell>,
    );

    const frame = screen.getByTestId('web-viewport-frame');
    const frameStyle = StyleSheet.flatten(frame.props.style);
    expect(frameStyle.maxWidth).toBe(WEB_APP_MAX_WIDTH);
    expect(frameStyle.maxHeight).toBe(WEB_APP_MAX_HEIGHT);
    expect(frameStyle.borderRadius).toBeGreaterThan(0);

    const hook = await renderHook(() => useWebViewportDimensions());
    expect(hook.result.current.width).toBe(WEB_APP_MAX_WIDTH);
    expect(hook.result.current.height).toBe(WEB_APP_MAX_HEIGHT);

    await hook.unmount();
    await screen.unmount();
  });
});
