import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NotoSansTamil_400Regular } from '@expo-google-fonts/noto-sans-tamil/400Regular';
import { NotoSansTamil_600SemiBold } from '@expo-google-fonts/noto-sans-tamil/600SemiBold';
import { NotoSansTamil_700Bold } from '@expo-google-fonts/noto-sans-tamil/700Bold';
import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular';
import { Poppins_500Medium } from '@expo-google-fonts/poppins/500Medium';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';
import { Yaldevi_400Regular } from '@expo-google-fonts/yaldevi/400Regular';
import { Yaldevi_600SemiBold } from '@expo-google-fonts/yaldevi/600SemiBold';
import { Yaldevi_700Bold } from '@expo-google-fonts/yaldevi/700Bold';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { queryClient } from '@/cache/queryClient';
import { DataState } from '@/components/ui/DataState';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { SidebarProvider } from '@/components/ui/SidebarNav';
import { useContentSync } from '@/hooks/useContentSync';
import { useProfileSync } from '@/hooks/useProfileSync';
import { AuthProvider, useAuth } from '@/services/auth/AuthProvider';
import { useTheme, type Theme } from '@/theme/useTheme';

export default function RootLayout() {
  const theme = useTheme();
  const rootStyle = useMemo(() => createRootStyle(theme), [theme]);

  return (
    <GestureHandlerRootView style={rootStyle.root}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SafeAreaProvider>
            <ErrorBoundary>
              <SidebarProvider>
                <RootNavigator />
              </SidebarProvider>
            </ErrorBoundary>
          </SafeAreaProvider>
        </AuthProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();
  useProfileSync();
  const sync = useContentSync();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Yaldevi_400Regular,
    Yaldevi_600SemiBold,
    Yaldevi_700Bold,
    NotoSansTamil_400Regular,
    NotoSansTamil_600SemiBold,
    NotoSansTamil_700Bold,
  });

  if (!fontsLoaded || loading) {
    return <View style={styles.loadingFallback} />;
  }

  return (
    <>
      <StatusBar style="dark" />
      {user && sync.error ? <DataState error={sync.error} onRetry={sync.retry} /> : null}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(onboarding)" />
        <Stack.Protected guard={!user}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
          <Stack.Screen name="search-results" />
          <Stack.Screen name="category/[id]" />
          <Stack.Screen name="guide/[id]" />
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
      backgroundColor: theme.colors.bgCanvas,
    },
  });
  return styles;
}
