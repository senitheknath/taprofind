import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataState } from '@/components/ui/DataState';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useStrings } from '@/content/useStrings';
import type { LanguageCode } from '@/domain/types';
import { useProfileQuery } from '@/hooks/useProfileSync';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { useProfileSyncState } from '@/store/profileSync';
import { useTheme } from '@/theme/useTheme';

export default function AccountPage() {
  const t = useStrings();
  const theme = useTheme();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const language = usePreferencesStore((state) => state.selectedLanguage);
  const setLanguage = usePreferencesStore((state) => state.setSelectedLanguage);
  const [signOutError, setSignOutError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const sync = useProfileSyncState();

  const profile = useProfileQuery();

  const choose = (value: LanguageCode) => setLanguage(value);
  const syncError = profile.error ?? sync.error;
  const syncing = !!user && !syncError && (sync.busy || profile.isPending);
  const initial = user
    ? (user.displayName ?? user.email ?? 'U').slice(0, 1).toLocaleUpperCase()
    : t.auth.guestLabel.slice(0, 1).toLocaleUpperCase();

  return (
    <Screen title={t.account.title}>
      <Card className="flex items-center gap-3.5">
        <div
          className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full text-[22px] font-medium"
          style={{
            backgroundColor: theme.colors.actionPrimary,
            color: theme.colors.textOnPrimary,
          }}
        >
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-medium" style={{ color: theme.colors.textPrimary }}>
            {user ? (user.displayName ?? t.account.title) : t.auth.guestLabel}
          </p>
          <p className="truncate text-[13px]" style={{ color: theme.colors.textMuted }}>
            {user?.email ?? t.auth.subtitle}
          </p>
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-base font-medium" style={{ color: theme.colors.textPrimary }}>
          {t.account.language}
        </h2>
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
          onPress={() => navigate('/welcome')}
        />
      )}
    </Screen>
  );
}
