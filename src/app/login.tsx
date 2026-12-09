import React, { useMemo, useState } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { DataState } from '@/components/ui/DataState';
import { useStrings } from '@/content/useStrings';
import { useAuth } from '@/services/auth/AuthProvider';
import { useTheme, type Theme } from '@/theme/useTheme';

export default function LoginScreen() {
  const t = useStrings();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const auth = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const login = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await auth.login();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const skip = () => {
    if (busy) return;
    auth.enterGuestMode();
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topBlock}>
          <BrandLogo variant="wordmark" width={168} />
          <Text accessibilityRole="header" style={styles.title}>
            {t.auth.title}
          </Text>
          <Text style={styles.subtitle}>{t.auth.subtitle}</Text>
        </View>

        <View style={styles.actionsBlock}>
          <Button
            label={t.auth.googleButton}
            iconName="User"
            pill
            onPress={() => {
              void login();
            }}
            disabled={busy || !!auth.setupError}
          />
          <Button
            label={t.common.skip}
            variant="link"
            onPress={skip}
            disabled={busy}
          />

        </View>

        <DataState
          loading={busy}
          error={failed ? new Error('auth-failed') : undefined}
          message={auth.setupError ? t.auth.setupUnavailable : failed ? t.auth.loginError : undefined}
        />
        {__DEV__ && auth.setupError ? <Text style={styles.devError}>{auth.setupError}</Text> : null}
      </ScrollView>

      <View style={styles.footerDock}>
        <Text style={styles.footerText}>{t.onboarding.page2Footer}</Text>
      </View>
    </SafeAreaView>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.colors.bgCanvas,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing['2xl'],
      gap: theme.spacing['2xl'],
    },
    topBlock: {
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    title: {
      ...theme.typography.largeTitle,
      color: theme.colors.textPrimary,
      textAlign: 'center',
    },
    subtitle: {
      ...theme.typography.body,
      color: theme.colors.textSecondary,
      textAlign: 'center',
      maxWidth: 340,
    },
    actionsBlock: {
      gap: theme.spacing.md,
    },
    devError: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
    footerDock: {
      paddingHorizontal: theme.spacing.xl,
      paddingBottom: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
    },
    footerText: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
  });
  return styles;
}
