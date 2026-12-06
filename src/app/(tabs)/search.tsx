import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { RecentSearchRow } from '@/components/features/RecentSearchRow';
import { AppHeader } from '@/components/ui/AppHeader';
import { Chip } from '@/components/ui/Chip';
import { DataState } from '@/components/ui/DataState';
import { FilterTableBar, type FilterChipOption } from '@/components/ui/FilterTable';
import { SearchBar } from '@/components/ui/SearchBar';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useSidebar } from '@/components/ui/SidebarNav';
import { LANGUAGE_CODES } from '@/content/languages';
import { useCitizenSearch } from '@/hooks/useCitizenSearch';
import { useStrings } from '@/content/useStrings';
import type { RecentSearch, ServiceType } from '@/domain/types';
import { usePopularSearches, useRecentSearches } from '@/hooks/useSearch';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme, type Theme } from '@/theme/useTheme';

type FilterChipKey = 'all' | ServiceType;

/**
 * Uber + Apple inspired Search screen (Ref Img 4):
 * Large Search header, pill SearchBar with language pill, horizontal filter chips,
 * hairline-divided recent search clock rows, and suggested topic pills.
 */
export default function SearchScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const sidebar = useSidebar();
  const language = usePreferencesStore((s) => s.selectedLanguage);
  const setLanguage = usePreferencesStore((s) => s.setSelectedLanguage);
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [queryText, setQueryText] = useState('');
  const [selectedType, setSelectedType] = useState<FilterChipKey>('all');

  const { data: recentSearches = [] } = useRecentSearches();
  const suggestions = usePopularSearches();
  const popularSearches = suggestions.data ?? [];

  const { openResults } = useCitizenSearch();
  const navigateToResults = useCallback(
    (rawQuery: string) => openResults(rawQuery, selectedType),
    [openResults, selectedType],
  );

  const handleSubmit = useCallback(() => {
    navigateToResults(queryText);
  }, [navigateToResults, queryText]);

  const handleSelectRecent = useCallback(
    (item: RecentSearch) => {
      navigateToResults(item.query);
    },
    [navigateToResults],
  );

  const handleLanguageChipPress = useCallback(() => {
    const next = LANGUAGE_CODES.at((LANGUAGE_CODES.indexOf(language) + 1) % LANGUAGE_CODES.length);
    if (next) setLanguage(next);
  }, [language, setLanguage]);

  const langBadge =
    language === 'si'
      ? strings.header.languageBadge.si
      : language === 'ta'
        ? strings.header.languageBadge.ta
        : strings.header.languageBadge.en;

  const filterOptions: FilterChipOption<FilterChipKey>[] = useMemo(
    () => [
      { key: 'all', label: strings.search.filters.all },
      { key: 'guide', label: strings.search.filters.guide, dotTone: 'primary' },
      { key: 'form', label: strings.search.filters.form, dotTone: 'neutral' },
      { key: 'gazette', label: strings.search.filters.gazette, dotTone: 'primary' },
    ],
    [strings],
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <AppHeader
        variant="large"
        title={strings.tabs.search}
        onMenuPress={sidebar?.openSidebar}
      >
        <SearchBar
          value={queryText}
          onChangeText={setQueryText}
          onSubmit={handleSubmit}
          rightChipLabel={langBadge}
          onPressRightChip={handleLanguageChipPress}
          rightChipAccessibilityLabel={`${strings.header.languagePillA11y}: ${langBadge}`}
        />
      </AppHeader>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <FilterTableBar
          filters={filterOptions}
          selectedKey={selectedType}
          onSelect={setSelectedType}
        />

        {recentSearches.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title={strings.search.recentSearchesTitle} />
            <View style={styles.recentList}>
              {recentSearches.map((item, idx) => (
                <RecentSearchRow
                  key={item.id}
                  item={item}
                  onPress={handleSelectRecent}
                  showDivider={idx < recentSearches.length - 1}
                />
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionHeader title={strings.search.popularSearchesTitle} />
          <DataState
            loading={suggestions.isPending}
            error={suggestions.error}
            onRetry={suggestions.refresh}
            offline={suggestions.resource?.offline}
            empty={suggestions.isSuccess && !popularSearches.length}
          />
          <View style={styles.chipsWrap}>
            {popularSearches.map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                variant="popular"
                onPress={() => navigateToResults(item.query)}
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.bgCanvas,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing['2xl'],
      gap: theme.spacing.lg,
    },
    section: {
      gap: theme.spacing.sm,
    },
    recentList: {
      gap: theme.spacing.xxs,
    },
    chipsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
  });
  return styles;
}
