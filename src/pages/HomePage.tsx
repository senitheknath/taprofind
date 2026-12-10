import React, { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HomeNewsSection } from '@/components/features/HomeNewsSection';
import { HomeSkylineHeader } from '@/components/features/HomeSkylineHeader';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Chip } from '@/components/ui/Chip';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { SegmentedControl, type SegmentOption } from '@/components/ui/SegmentedControl';
import type { AppStrings } from '@/content/strings';
import { useStrings } from '@/content/useStrings';
import type { EmergencyNumber, LanguageCode } from '@/domain/types';
import { useBootstrap } from '@/hooks/useBootstrap';
import { useCategories } from '@/hooks/useCategories';
import { useCitizenSearch } from '@/hooks/useCitizenSearch';
import { useEmergencyNumbers } from '@/hooks/useEmergencyNumbers';
import { useLifeEvents } from '@/hooks/useLifeEvents';
import { useRecentGuides } from '@/hooks/useRecentGuides';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme } from '@/theme/useTheme';
import { callNumber } from '@/utils/callNumber';
import { getUserInitials, resolveCategoryIcon } from '@/utils/categoryVisuals';
import { haptics } from '@/utils/haptics';
import { MAX_QUERY_LENGTH } from '@/utils/sanitizeQuery';

function getGreetingPrefix(strings: AppStrings): string {
  const hour = new Date().getHours();
  if (hour < 12) return strings.home.greetingMorning;
  if (hour < 18) return strings.home.greetingAfternoon;
  return strings.home.greetingEvening;
}

export default function HomePage() {
  const theme = useTheme();
  const strings = useStrings();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { openResults } = useCitizenSearch();

  const selectedLanguage = usePreferencesStore((s) => s.selectedLanguage);
  const setSelectedLanguage = usePreferencesStore((s) => s.setSelectedLanguage);

  const [query, setQuery] = useState('');
  const [languageSheetOpen, setLanguageSheetOpen] = useState(false);

  const bootstrap = useBootstrap();
  const { data: categories = [] } = useCategories();
  const { data: lifeEvents = [] } = useLifeEvents();
  const { data: emergencyNumbers = [] } = useEmergencyNumbers();
  const { data: recentGuides = [] } = useRecentGuides();

  const quickHorizontalItems = useMemo(() => {
    if (recentGuides.length > 0) {
      return recentGuides.slice(0, 5).map((item) => ({
        id: `recent-guide-${item.catalogId}`,
        title: item.title,
        catalogId: item.catalogId,
        query: undefined as string | undefined,
        icon: resolveCategoryIcon(item.categoryId, 'FileText'),
      }));
    }
    return lifeEvents.slice(0, 5).map((event) => ({
      id: `life-${event.id}`,
      title: event.label,
      catalogId: undefined as string | undefined,
      query: event.query,
      icon: resolveCategoryIcon(event.id, 'FileText'),
    }));
  }, [recentGuides, lifeEvents]);

  const initials = getUserInitials(user?.displayName, user?.email, strings.auth.guestLabel);
  const displayName = user
    ? (user.displayName ?? user.email ?? strings.account.title)
    : strings.auth.guestLabel;
  const greeting = getGreetingPrefix(strings);

  const languageOptions: SegmentOption<LanguageCode>[] = useMemo(
    () => [
      { value: 'en', label: strings.more.segments.en },
      { value: 'si', label: strings.more.segments.si },
      { value: 'ta', label: strings.more.segments.ta },
    ],
    [strings],
  );

  const handleSubmitSearch = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (openResults(query)) {
        setQuery('');
        return;
      }
      if (!query.trim()) {
        navigate('/search');
      }
    },
    [query, openResults, navigate],
  );

  const handleRefresh = useCallback(() => {
    void bootstrap.refresh().catch(() => undefined);
  }, [bootstrap]);

  const handleEmergencyPress = useCallback(
    (item: EmergencyNumber) => {
      void callNumber(item.number).then((opened) => {
        if (!opened && typeof window !== 'undefined') window.alert(strings.data.linkUnavailable);
      });
    },
    [strings],
  );

  return (
    <div className="flex flex-1 flex-col pb-32" style={{ backgroundColor: theme.colors.bgCanvas }}>
      <HomeSkylineHeader
        initials={initials}
        greeting={greeting}
        displayName={displayName}
        avatarA11y={strings.header.avatarA11y}
        languageA11y={strings.header.languagePillA11y}
        onPressProfile={() => {
          haptics.selection();
          navigate('/more');
        }}
        onPressLanguage={() => {
          haptics.selection();
          setLanguageSheetOpen(true);
        }}
      />

      <main className="relative z-10 mx-auto -mt-2 flex w-full max-w-5xl flex-col gap-5 px-4">
        <h1
          className="text-[26px] leading-[34px] font-semibold tracking-tight sm:text-[30px] sm:leading-[38px]"
          style={{ color: theme.colors.textPrimary }}
        >
          {strings.home.heroQuestion}
        </h1>

        {/* Search Box */}
        <form
          onSubmit={handleSubmitSearch}
          className="flex min-h-[52px] items-center gap-1 rounded-[18px] border pr-1.5 pl-1"
          style={{
            backgroundColor: theme.colors.bgSurface,
            borderColor: theme.colors.borderSubtle,
          }}
        >
          <button
            type="button"
            onClick={() => {
              haptics.selection();
              if (!openResults(query)) navigate('/search');
              else setQuery('');
            }}
            aria-label={strings.header.openSearchA11y}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center"
          >
            <Icon name="Search" size={theme.sizes.iconMd} color={theme.colors.textMuted} />
          </button>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={strings.header.searchPlaceholder}
            maxLength={MAX_QUERY_LENGTH}
            aria-label={strings.header.searchPlaceholder}
            className="min-h-[44px] min-w-0 flex-1 bg-transparent text-[14px] outline-none sm:text-[15px]"
            style={{ color: theme.colors.textPrimary }}
          />
          <button
            type="button"
            onClick={() => {
              haptics.selection();
              navigate('/search');
            }}
            aria-label={strings.header.openSearchA11y}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[14px] transition-opacity hover:opacity-80"
            style={{ backgroundColor: theme.colors.bgField }}
          >
            <Icon name="Sliders" size={theme.sizes.iconSm} color={theme.colors.textPrimary} />
          </button>
        </form>

        {/* Category Pills */}
        {categories.length > 0 ? (
          <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 py-0.5">
            <Chip
              label={strings.search.filters.all}
              selected
              onPress={() => navigate('/categories')}
            />
            {categories.map((category) => (
              <Chip
                key={category.id}
                label={category.name}
                iconName={resolveCategoryIcon(category.id, category.iconName)}
                onPress={() => navigate(`/category/${encodeURIComponent(category.id)}`)}
              />
            ))}
          </div>
        ) : null}

        <DataState
          error={bootstrap.error}
          onRetry={handleRefresh}
          offline={bootstrap.data?.offline}
        />

        {/* Recently Viewed Guides / Citizen Topics */}
        {quickHorizontalItems.length > 0 ? (
          <section className="flex flex-col gap-3">
            <h2
              className="text-lg font-semibold"
              style={{ color: theme.colors.textPrimary }}
            >
              {recentGuides.length > 0 ? strings.home.recentTitle : strings.home.lifeEventsTitle}
            </h2>
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
              {quickHorizontalItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    haptics.selection();
                    if (item.catalogId) {
                      navigate(`/guide/${encodeURIComponent(item.catalogId)}`);
                    } else if (item.query) {
                      openResults(item.query);
                    }
                  }}
                  aria-label={item.title}
                  className="flex min-h-[84px] w-[200px] shrink-0 cursor-pointer items-center gap-3 rounded-3xl border p-3 text-left transition-opacity hover:opacity-85"
                  style={{
                    backgroundColor: theme.colors.bgSurface,
                    borderColor: theme.colors.borderSubtle,
                  }}
                >
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: theme.colors.brand100 }}
                  >
                    <Icon
                      name={item.icon}
                      size={theme.sizes.iconSm}
                      color={theme.colors.actionPrimary}
                    />
                  </div>
                  <span
                    className="line-clamp-2 flex-1 text-[13px] font-semibold leading-5"
                    style={{ color: theme.colors.textPrimary }}
                  >
                    {item.title}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {/* Latest Government News */}
        <HomeNewsSection />

        {/* Emergency Helplines */}
        {emergencyNumbers.length > 0 ? (
          <section className="flex flex-col gap-3">
            <h2
              className="text-lg font-semibold"
              style={{ color: theme.colors.textPrimary }}
            >
              {strings.home.emergencyTitle}
            </h2>
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              {emergencyNumbers.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    haptics.medium();
                    handleEmergencyPress(item);
                  }}
                  aria-label={`${item.number} ${item.label}`}
                  className="flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-3xl border p-3 text-center transition-opacity hover:opacity-85"
                  style={{
                    backgroundColor: theme.colors.bgSurface,
                    borderColor: theme.colors.borderSubtle,
                  }}
                >
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-full"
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
                  <span
                    className="text-lg font-semibold tabular-nums"
                    style={{
                      color:
                        item.variant === 'police'
                          ? theme.colors.semanticDanger
                          : theme.colors.textPrimary,
                    }}
                  >
                    {item.number}
                  </span>
                  <span
                    className="w-full truncate text-xs"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <BottomSheet
        visible={languageSheetOpen}
        title={strings.account.language}
        onClose={() => setLanguageSheetOpen(false)}
      >
        <SegmentedControl
          options={languageOptions}
          selectedValue={selectedLanguage}
          onSelect={(code) => {
            setSelectedLanguage(code);
            setLanguageSheetOpen(false);
          }}
        />
        <p className="pb-2 text-[12.5px]" style={{ color: theme.colors.textMuted }}>
          {strings.more.languageCaption}
        </p>
      </BottomSheet>
    </div>
  );
}
