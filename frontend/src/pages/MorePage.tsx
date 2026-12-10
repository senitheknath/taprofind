import React, { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { SegmentedControl, type SegmentOption } from '@/components/ui/SegmentedControl';
import { formatString } from '@/content/format';
import { useStrings } from '@/content/useStrings';
import type { LanguageCode } from '@/domain/types';
import { useEmergencyNumbers } from '@/hooks/useEmergencyNumbers';
import { useSavedCount } from '@/hooks/useSaved';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme } from '@/theme/useTheme';
import { callNumber } from '@/utils/callNumber';
import { getUserInitials } from '@/utils/categoryVisuals';
import { haptics } from '@/utils/haptics';

const SCALE_STEPS = [0, 1, 2, 3, 4] as const;

export default function MorePage() {
  const navigate = useNavigate();
  const theme = useTheme();
  const strings = useStrings();
  const { user, logout } = useAuth();

  const selectedLanguage = usePreferencesStore((s) => s.selectedLanguage);
  const setSelectedLanguage = usePreferencesStore((s) => s.setSelectedLanguage);
  const themeMode = usePreferencesStore((s) => s.themeMode);
  const setThemeMode = usePreferencesStore((s) => s.setThemeMode);
  const textScaleIndex = usePreferencesStore((s) => s.textScaleIndex);
  const setTextScaleIndex = usePreferencesStore((s) => s.setTextScaleIndex);

  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<unknown>(null);

  const savedCount = useSavedCount();
  const emergency = useEmergencyNumbers();
  const emergencyNumbers = emergency.data ?? [];

  const segmentOptions: SegmentOption<LanguageCode>[] = useMemo(
    () => [
      { value: 'en', label: strings.more.segments.en },
      { value: 'si', label: strings.more.segments.si },
      { value: 'ta', label: strings.more.segments.ta },
    ],
    [strings],
  );

  const handleEmergency = useCallback(
    (item: { number: string }) => {
      void callNumber(item.number).then((opened) => {
        if (!opened && typeof window !== 'undefined') window.alert(strings.data.linkUnavailable);
      });
    },
    [strings],
  );

  const handleSignOut = useCallback(() => {
    if (!user) {
      navigate('/welcome');
      return;
    }
    haptics.medium();
    setSignOutError(null);
    setSigningOut(true);
    void logout()
      .catch(setSignOutError)
      .finally(() => setSigningOut(false));
  }, [user, navigate, logout]);

  const initials = getUserInitials(user?.displayName, user?.email, strings.auth.guestLabel);
  const scaleLabels = strings.more.textSizeLabels;
  const scaleLabel = scaleLabels.at(textScaleIndex) ?? scaleLabels[0] ?? '';

  return (
    <div className="flex flex-1 flex-col pb-32" style={{ backgroundColor: theme.colors.bgCanvas }}>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 pt-4">
        <h1
          className="font-semibold"
          style={{ ...theme.typography.largeTitle, color: theme.colors.textPrimary }}
        >
          {strings.more.headerTitle}
        </h1>

        {/* Citizen Identity Card */}
        <button
          type="button"
          onClick={() => {
            haptics.selection();
            navigate('/account');
          }}
          aria-label={strings.account.title}
          className="flex cursor-pointer items-center gap-4 rounded-3xl border p-4 text-left transition-opacity hover:opacity-85"
          style={{
            backgroundColor: theme.colors.bgSurface,
            borderColor: theme.colors.borderSubtle,
          }}
        >
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-semibold"
            style={{
              backgroundColor: theme.colors.actionPrimary,
              color: theme.colors.textOnPrimary,
            }}
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-semibold" style={{ color: theme.colors.textPrimary }}>
              {user ? (user.displayName ?? strings.account.title) : strings.auth.guestLabel}
            </p>
            <p className="truncate text-[12.5px]" style={{ color: theme.colors.textMuted }}>
              {user?.email ?? strings.auth.googleButton}
            </p>
            {user && savedCount.ready ? (
              <p className="truncate text-[12.5px] tabular-nums" style={{ color: theme.colors.textMuted }}>
                {formatString(strings.more.savedCount, { count: savedCount.count })}
              </p>
            ) : null}
          </div>
        </button>

        {/* LANGUAGE */}
        <section className="flex flex-col gap-2">
          <p className="px-1 text-xs font-medium tracking-wider" style={{ color: theme.colors.textMuted }}>
            {strings.account.language.toUpperCase()}
          </p>
          <SegmentedControl
            options={segmentOptions}
            selectedValue={selectedLanguage}
            onSelect={setSelectedLanguage}
          />
        </section>

        {/* PREFERENCES */}
        <section className="flex flex-col gap-2">
          <p className="px-1 text-xs font-medium tracking-wider" style={{ color: theme.colors.textMuted }}>
            {strings.more.preferencesTitle.toUpperCase()}
          </p>
          <div
            className="overflow-hidden rounded-3xl border"
            style={{
              backgroundColor: theme.colors.bgSurface,
              borderColor: theme.colors.borderSubtle,
            }}
          >
            {/* Dark Mode */}
            <div className="flex min-h-[56px] items-center gap-3 px-4 py-3">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: theme.colors.brand100 }}
              >
                <Icon
                  name={themeMode === 'dark' ? 'Moon' : 'Sun'}
                  size={theme.sizes.iconSm}
                  color={theme.colors.actionPrimary}
                />
              </div>
              <span className="flex-1 text-[15px] font-medium" style={{ color: theme.colors.textPrimary }}>
                {strings.more.darkMode}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={themeMode === 'dark'}
                aria-label={strings.more.darkMode}
                onClick={() => {
                  haptics.selection();
                  setThemeMode(themeMode === 'dark' ? 'light' : 'dark');
                }}
                className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors"
                style={{
                  backgroundColor:
                    themeMode === 'dark' ? theme.colors.actionPrimary : theme.colors.bgField,
                }}
              >
                <span
                  className="inline-block h-6 w-6 rounded-full bg-white shadow transition-transform"
                  style={{
                    transform: themeMode === 'dark' ? 'translateX(20px)' : 'translateX(0)',
                  }}
                />
              </button>
            </div>

            <div className="h-px" style={{ backgroundColor: theme.colors.borderSubtle }} />

            {/* Text Size */}
            <div className="flex flex-col gap-3 px-4 py-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold"
                  style={{
                    backgroundColor: theme.colors.brand100,
                    color: theme.colors.actionPrimary,
                  }}
                >
                  Aa
                </div>
                <span className="flex-1 text-[15px] font-medium" style={{ color: theme.colors.textPrimary }}>
                  {strings.more.textSize}
                </span>
                <span className="text-[13px]" style={{ color: theme.colors.textMuted }}>
                  {scaleLabel}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={textScaleIndex <= 0}
                  aria-label={strings.more.decreaseTextSizeA11y}
                  onClick={() => {
                    haptics.selection();
                    setTextScaleIndex(textScaleIndex - 1);
                  }}
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[13px] font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                  style={{
                    backgroundColor: theme.colors.bgField,
                    color: theme.colors.textPrimary,
                  }}
                >
                  A-
                </button>

                <div className="flex flex-1 items-center justify-evenly">
                  {SCALE_STEPS.map((step) => {
                    const active = step <= textScaleIndex;
                    const stepLabel = scaleLabels.at(step) ?? scaleLabels[0] ?? '';
                    return (
                      <button
                        key={step}
                        type="button"
                        onClick={() => {
                          haptics.selection();
                          setTextScaleIndex(step);
                        }}
                        aria-label={formatString(strings.more.textSizeOptionA11y, { label: stepLabel })}
                        className="inline-flex h-11 w-9 cursor-pointer items-center justify-center"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor: active
                              ? theme.colors.actionPrimary
                              : theme.colors.borderStrong,
                          }}
                        />
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={textScaleIndex >= 4}
                  aria-label={strings.more.increaseTextSizeA11y}
                  onClick={() => {
                    haptics.selection();
                    setTextScaleIndex(textScaleIndex + 1);
                  }}
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[13px] font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                  style={{
                    backgroundColor: theme.colors.bgField,
                    color: theme.colors.textPrimary,
                  }}
                >
                  A+
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* PUBLIC RESOURCES */}
        <section className="flex flex-col gap-2">
          <p className="px-1 text-xs font-medium tracking-wider" style={{ color: theme.colors.textMuted }}>
            {strings.more.libraryTitle.toUpperCase()}
          </p>
          <div
            className="overflow-hidden rounded-3xl border"
            style={{
              backgroundColor: theme.colors.bgSurface,
              borderColor: theme.colors.borderSubtle,
            }}
          >
            <button
              type="button"
              onClick={() => {
                haptics.selection();
                navigate('/feedback');
              }}
              aria-label={strings.more.feedbackTitle}
              className="flex min-h-[56px] w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-opacity hover:opacity-80"
            >
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: theme.colors.brand100 }}
              >
                <Icon name="HelpCircle" size={theme.sizes.iconSm} color={theme.colors.actionPrimary} />
              </div>
              <span className="flex-1 text-[15px] font-medium" style={{ color: theme.colors.textPrimary }}>
                {strings.more.feedbackTitle}
              </span>
              <Icon name="ChevronRight" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
            </button>

            <div className="h-px" style={{ backgroundColor: theme.colors.borderSubtle }} />

            <button
              type="button"
              onClick={() => {
                haptics.selection();
                navigate('/search-results?browse=1&type=gazette');
              }}
              aria-label={strings.more.gazettesTitle}
              className="flex min-h-[56px] w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-opacity hover:opacity-80"
            >
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: theme.colors.brand100 }}
              >
                <Icon name="Shield" size={theme.sizes.iconSm} color={theme.colors.actionPrimary} />
              </div>
              <span className="flex-1 text-[15px] font-medium" style={{ color: theme.colors.textPrimary }}>
                {strings.more.gazettesTitle}
              </span>
              <Icon name="ChevronRight" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
            </button>
          </div>
        </section>

        {/* Emergency Helplines */}
        {emergencyNumbers.length > 0 ? (
          <section className="flex flex-col gap-2">
            <p className="px-1 text-xs font-medium tracking-wider" style={{ color: theme.colors.textMuted }}>
              {strings.more.emergencyTitle.toUpperCase()}
            </p>
            <div
              className="overflow-hidden rounded-3xl border"
              style={{
                backgroundColor: theme.colors.bgSurface,
                borderColor: theme.colors.borderSubtle,
              }}
            >
              {emergencyNumbers.map((item, idx) => (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      haptics.medium();
                      handleEmergency(item);
                    }}
                    aria-label={`${item.number} ${item.label}`}
                    className="flex min-h-[56px] w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-opacity hover:opacity-80"
                  >
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                      style={{
                        backgroundColor:
                          item.variant === 'police'
                            ? theme.colors.semanticDangerBg
                            : theme.colors.brand100,
                      }}
                    >
                      <Icon
                        name={item.iconName}
                        size={theme.sizes.iconSm}
                        color={
                          item.variant === 'police'
                            ? theme.colors.semanticDanger
                            : theme.colors.actionPrimary
                        }
                      />
                    </div>
                    <span className="flex-1 text-[15px] font-medium" style={{ color: theme.colors.textPrimary }}>
                      {item.label}
                    </span>
                    <span
                      className="text-[13px] font-semibold tabular-nums"
                      style={{ color: theme.colors.textLink }}
                    >
                      {item.number}
                    </span>
                  </button>
                  {idx < emergencyNumbers.length - 1 ? (
                    <div className="h-px" style={{ backgroundColor: theme.colors.borderSubtle }} />
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <DataState error={signOutError} />

        {/* Sign Out / Sign In */}
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          aria-label={user ? strings.auth.signOut : strings.auth.googleButton}
          className="flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-5 text-[15px] font-semibold transition-opacity hover:opacity-85 disabled:opacity-50"
          style={{
            backgroundColor: theme.colors.bgSurface,
            borderColor: theme.colors.borderSubtle,
            color: theme.colors.textPrimary,
          }}
        >
          <Icon name={user ? 'LogOut' : 'User'} size={theme.sizes.iconSm} color={theme.colors.textPrimary} />
          <span>{user ? strings.auth.signOut : strings.auth.googleButton}</span>
        </button>

        <p className="pt-1 text-center text-[12.5px]" style={{ color: theme.colors.textMuted }}>
          {`${strings.app.name} 1.0.0 · ${strings.more.headerSubtitle}`}
        </p>
      </main>
    </div>
  );
}
