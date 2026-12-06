import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataState } from '@/components/ui/DataState';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useStrings } from '@/content/useStrings';
import type { LanguageCode } from '@/domain/types';
import { getOrCreateProfile } from '@/repositories/profileRepository';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { useProfileSyncState } from '@/store/profileSync';
import { useTheme, type Theme } from '@/theme/useTheme';

export default function AccountScreen() {
  const t = useStrings();
  const theme = useTheme();
  const router = useRouter();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { user, logout } = useAuth();
  const language = usePreferencesStore((state) => state.selectedLanguage);
  const setLanguage = usePreferencesStore((state) => state.setSelectedLanguage);
  const [signOutError, setSignOutError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const sync = useProfileSyncState();

  const profile = useQuery({
    queryKey: [user?.uid, 'profile'],
    enabled: !!user,
    queryFn: () => getOrCreateProfile(user!.uid, language),
    staleTime: 24 * 60 * 60_000,
  });

  const choose = (value: LanguageCode) => setLanguage(value);
  const syncError = profile.error ?? sync.error;
  const syncing = !!user && !syncError && (sync.busy || profile.isPending);
  const initial = user
    ? (user.displayName ?? user.email ?? 'U').slice(0, 1).toLocaleUpperCase()
    : t.auth.guestLabel.slice(0, 1).toLocaleUpperCase();

  return (
    <Screen title={t.account.title}>
      <Card style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text maxFontSizeMultiplier={1.2} style={styles.avatarInitial}>
            {initial}
          </Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>
            {user ? (user.displayName ?? t.account.title) : t.auth.guestLabel}
          </Text>
          <Text style={styles.profileEmail}>{user?.email ?? t.auth.subtitle}</Text>
        </View>
      </Card>

      <Card style={styles.languageCard}>
        <Text style={styles.sectionTitle}>{t.account.language}</Text>
        <SegmentedControl
          options={[
            { value: 'en', label: t.more.segments.en },
            { value: 'si', label: t.more.segments.si },
            { value: 'ta', label: t.more.segments.ta },
          ]}
          selectedValue={language}
          onSelect={choose}
        />
        {user ? (
          <DataState
            loading={syncing}
            message={syncing ? t.account.syncing : undefined}
            error={syncError}
            onRetry={() => {
              sync.requestRetry();
              return profile.refetch();
            }}
          />
        ) : null}
      </Card>

      {user ? (
        <>
          <DataState error={signOutError} />
          <Button
            label={t.auth.signOut}
            variant="danger"
            iconName="LogOut"
            pill
            onPress={() => {
              setSignOutError(null);
              setBusy(true);
              void logout()
                .catch(setSignOutError)
                .finally(() => setBusy(false));
            }}
            disabled={busy}
          />
        </>
      ) : (
        <Button
          label={t.auth.googleButton}
          iconName="User"
          pill
          onPress={() => router.push('/login')}
        />
      )}
    </Screen>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    profileCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    avatar: {
      width: theme.sizes.avatarLg,
      height: theme.sizes.avatarLg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitial: {
      ...theme.typography.appTitle,
      color: theme.colors.textOnPrimary,
    },
    profileInfo: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    profileName: {
      ...theme.typography.screenTitle,
      color: theme.colors.textPrimary,
    },
    profileEmail: {
      ...theme.typography.footer,
      color: theme.colors.textMuted,
    },
    languageCard: {
      gap: theme.spacing.md,
    },
    sectionTitle: {
      ...theme.typography.sectionTitle,
      color: theme.colors.textPrimary,
    },
  });
  return styles;
}
