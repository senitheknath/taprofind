import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { LoadingState } from '@/components/ui/LoadingState';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme, type Theme } from '@/theme/useTheme';

export default function IndexRedirect() {
  const { user, guest } = useAuth();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const hasCompletedOnboarding = usePreferencesStore((s) => s.hasCompletedOnboarding);
  const hasHydrated = usePreferencesStore((s) => s.hasHydrated);

  if (!hasHydrated) {
    return (
      <View style={styles.container}>
        <LoadingState />
      </View>
    );
  }

  if (hasCompletedOnboarding) {
    return <Redirect href={user || guest ? '/(tabs)' : '/(onboarding)/welcome'} />;
  }

  return <Redirect href="/(onboarding)/language" />;
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.bgCanvas,
    },
  });
  return styles;
}
