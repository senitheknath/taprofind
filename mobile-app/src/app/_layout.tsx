import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Appearance, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Lexend_400Regular } from '@expo-google-fonts/lexend/400Regular';
import { Lexend_500Medium } from '@expo-google-fonts/lexend/500Medium';
import { Lexend_600SemiBold } from '@expo-google-fonts/lexend/600SemiBold';
import { NotoSansSinhala_400Regular } from '@expo-google-fonts/noto-sans-sinhala/400Regular';
import { NotoSansSinhala_500Medium } from '@expo-google-fonts/noto-sans-sinhala/500Medium';
import { NotoSansSinhala_600SemiBold } from '@expo-google-fonts/noto-sans-sinhala/600SemiBold';
import { NotoSansTamil_400Regular } from '@expo-google-fonts/noto-sans-tamil/400Regular';
import { NotoSansTamil_500Medium } from '@expo-google-fonts/noto-sans-tamil/500Medium';
import { NotoSansTamil_600SemiBold } from '@expo-google-fonts/noto-sans-tamil/600SemiBold';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { queryClient } from '@/cache/queryClient';
import { DataState } from '@/components/ui/DataState';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { LoadingState } from '@/components/ui/LoadingState';
import { WebViewportShell } from '@/components/ui/WebViewportShell';
import { useContentSync } from '@/hooks/useContentSync';
import { useProfileSync } from '@/hooks/useProfileSync';
import { AuthProvider, useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme, type Theme } from '@/theme/useTheme';

const FONT_LOAD_TIMEOUT_MS = 5000;

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const theme = useTheme();
  const rootStyle = useMemo(() => createRootStyle(theme), [theme]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      if (typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.style.colorScheme = theme.mode;
      }
      return;
    }
    try {
      Appearance.setColorScheme?.(theme.mode);
    } catch {
      // Ignore platforms that disallow runtime scheme overrides.
    }
  }, [theme.mode]);

  return (
    <GestureHandlerRootView style={rootStyle.root}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SafeAreaProvider>
            <WebViewportShell>
              <ErrorBoundary>
                <RootNavigator />
              </ErrorBoundary>
            </WebViewportShell>
          </SafeAreaProvider>
        </AuthProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { user, guest, loading } = useAuth();
  const hasHydrated = usePreferencesStore((state) => state.hasHydrated);
  const setFontsAvailable = usePreferencesStore((state) => state.setFontsAvailable);
  useProfileSync();
  const sync = useContentSync();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const splashHidden = useRef(false);
  const [fontTimedOut, setFontTimedOut] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    Lexend_400Regular,
    Lexend_500Medium,
    Lexend_600SemiBold,
    NotoSansSinhala_400Regular,
    NotoSansSinhala_500Medium,
    NotoSansSinhala_600SemiBold,
    NotoSansTamil_400Regular,
    NotoSansTamil_500Medium,
    NotoSansTamil_600SemiBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) return;
    const timer = setTimeout(() => {
      setFontTimedOut(true);
    }, FONT_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [fontsLoaded, fontError]);

  const fontsSettled = fontsLoaded || !!fontError || fontTimedOut;

  useEffect(() => {
    if (fontsLoaded && !fontError) {
      setFontsAvailable(true);
    } else if (fontError || fontTimedOut) {
      setFontsAvailable(false);
    }
  }, [fontsLoaded, fontError, fontTimedOut, setFontsAvailable]);

  const appReady = fontsSettled && hasHydrated && !loading;

  useEffect(() => {
    if (!appReady || splashHidden.current) return;
    splashHidden.current = true;
    void SplashScreen.hideAsync().catch(() => undefined);
  }, [appReady]);

  if (!appReady) {
    return (
      <View style={styles.loadingFallback}>
        <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
        <LoadingState />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      {user && sync.error ? (
        <SafeAreaView edges={['top']} style={styles.syncErrorBanner}>
          <DataState error={sync.error} onRetry={sync.retry} />
        </SafeAreaView>
      ) : null}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(onboarding)" />
        <Stack.Protected guard={!!user || guest}>
          <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
          <Stack.Screen name="search-results" />
          <Stack.Screen name="category/[id]" />
          <Stack.Screen name="department/[id]" />
          <Stack.Screen name="guide/[id]" />
          <Stack.Screen name="news-bookmarks" />
          <Stack.Screen name="feedback" />
          <Stack.Screen name="account" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

function createRootStyle(theme: Theme) {
  const styles = StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: theme.colors.bgCanvas,
    },
  });
  return styles;
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    loadingFallback: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.bgCanvas,
    },
    syncErrorBanner: {
      backgroundColor: theme.colors.bgCanvas,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.xs,
    },
  });
  return styles;
}
