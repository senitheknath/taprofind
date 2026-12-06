import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CategoryGrid } from '@/components/features/CategoryGrid';
import { EmergencyRow } from '@/components/features/EmergencyRow';
import { RecentSearchRow } from '@/components/features/RecentSearchRow';
import { WelcomeHeader } from '@/components/features/WelcomeHeader';
import { Chip } from '@/components/ui/Chip';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useStrings } from '@/content/useStrings';
import type { Category, EmergencyNumber, RecentSearch } from '@/domain/types';
import { useBootstrap } from '@/hooks/useBootstrap';
import { useHomeCategories } from '@/hooks/useCategories';
import { useEmergencyNumbers } from '@/hooks/useEmergencyNumbers';
import { useLifeEvents } from '@/hooks/useLifeEvents';
import { useRecentSearches } from '@/hooks/useSearch';
import { useTheme, type Theme } from '@/theme/useTheme';
import { callNumber } from '@/utils/callNumber';
import { haptics } from '@/utils/haptics';
import { useCitizenSearch } from '@/hooks/useCitizenSearch';

/**
 * Uber + Apple inspired citizen Home screen:
 * - Rounded pill SearchBar + language dropdown pill in WelcomeHeader
 * - Quick top-2 recent searches right under search (when available)
 * - Uber-style 4-col "Suggestions" square icon grid with "See all"
 * - Bold Taprofind blue Citizen Spotlight promo card linking to all verified guides
 * - Popular citizen topics & Emergency helpline cards
 */
export default function HomeScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { openResults } = useCitizenSearch();
  const [query, setQuery] = useState('');

  const bootstrap = useBootstrap();
  const { data: lifeEvents = [] } = useLifeEvents();
  const { data: homeCategories = [] } = useHomeCategories();
  const { data: emergencyNumbers = [] } = useEmergencyNumbers();
  const { data: recentSearches = [] } = useRecentSearches();

  const quickRecent = useMemo(() => recentSearches.slice(0, 2), [recentSearches]);

  const handleSubmitSearch = useCallback(() => {
    if (openResults(query)) setQuery('');
  }, [query, openResults]);

  const handleAllGuides = useCallback(() => {
    router.push({ pathname: '/search-results', params: { browse: '1', type: 'guide' } });
  }, [router]);

  const handleSeeAllCategories = useCallback(() => {
    router.navigate('/(tabs)/categories');
  }, [router]);

  const handleSelectCategory = useCallback(
    (category: Category) => {
      router.push({ pathname: '/category/[id]', params: { id: category.id } });
    },
    [router],
  );

  const handleSelectRecent = useCallback(
    (item: RecentSearch) => {
      openResults(item.query);
    },
    [openResults],
  );

  const handleEmergencyPress = useCallback(
    (item: EmergencyNumber) => {
      void callNumber(item.number).then((opened) => {
        if (!opened) Alert.alert(strings.data.linkUnavailable);
      });
    },
    [strings],
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <WelcomeHeader query={query} onChangeQuery={setQuery} onSubmitSearch={handleSubmitSearch} />

      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={bootstrap.isFetching && !bootstrap.isPending}
            onRefresh={() => {
              void bootstrap.refresh().catch(() => undefined);
            }}
          />
        }
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <DataState
          loading={bootstrap.isPending}
          error={bootstrap.error}
          onRetry={bootstrap.refresh}
          offline={bootstrap.data?.offline}
          empty={!!bootstrap.data && !homeCategories.length}
        />

        {quickRecent.length > 0 ? (
          <View style={styles.recentGroup}>
            {quickRecent.map((item, idx) => (
              <RecentSearchRow
                key={item.id}
                item={item}
                subtitle={strings.home.recentTitle}
                onPress={handleSelectRecent}
                showDivider={idx < quickRecent.length - 1}
              />
            ))}
          </View>
        ) : null}

        {homeCategories.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader
              title={strings.home.citizenServicesTitle}
              actionLabel={strings.home.seeAll}
              onActionPress={handleSeeAllCategories}
            />
            <CategoryGrid
              categories={homeCategories}
              onSelectCategory={handleSelectCategory}
              compact
              showBadges
            />
          </View>
        ) : null}

        <Pressable
          onPress={() => {
            haptics.light();
            handleAllGuides();
          }}
          accessibilityRole="button"
          accessibilityLabel={strings.home.spotlightTitle}
          style={({ pressed }) => [styles.spotlightCard, pressed && styles.spotlightPressed]}
        >
          <View style={styles.spotlightCopy}>
            <Text style={styles.spotlightTitle}>{strings.home.spotlightTitle}</Text>
            <Text style={styles.spotlightSubtitle}>{strings.home.spotlightSubtitle}</Text>
            <View style={styles.spotlightCtaRow}>
              <Text style={styles.spotlightCta}>{strings.home.spotlightAction}</Text>
              <Icon name="ChevronRight" size={theme.sizes.iconSm} color={theme.colors.textOnPrimary} />
            </View>
          </View>
          <View style={styles.spotlightBadge}>
            <Icon name="FileText" size={theme.sizes.iconXl} color={theme.colors.actionPrimary} />
          </View>
        </Pressable>

        {lifeEvents.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader
              title={strings.home.lifeEventsTitle}
              actionLabel={strings.home.allGuides}
              onActionPress={handleAllGuides}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {lifeEvents.map((event) => (
                <Chip
                  key={event.id}
                  label={event.label}
                  variant="filter"
                  onPress={() =>
                    openResults(event.query)
                  }
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {emergencyNumbers.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title={strings.home.emergencyTitle} />
            <EmergencyRow items={emergencyNumbers} onPressItem={handleEmergencyPress} />
          </View>
        ) : null}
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
      gap: theme.spacing.xl,
    },
    recentGroup: {
      gap: theme.spacing.xxs,
    },
    section: {
      gap: theme.spacing.sm,
    },
    spotlightCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.actionPrimary,
      borderRadius: theme.radius.xl,
      padding: theme.spacing.xl,
      gap: theme.spacing.md,
    },
    spotlightPressed: {
      opacity: 0.92,
    },
    spotlightCopy: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    spotlightTitle: {
      ...theme.typography.screenTitle,
      fontFamily: theme.fontFamilies.headingBold,
      color: theme.colors.textOnPrimary,
    },
    spotlightSubtitle: {
      ...theme.typography.footer,
      color: theme.colors.textOnPrimary,
    },
    spotlightCtaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xxs,
      marginTop: theme.spacing.xs,
    },
    spotlightCta: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textOnPrimary,
    },
    spotlightBadge: {
      width: theme.sizes.avatarLg,
      height: theme.sizes.avatarLg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.white,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipsRow: {
      gap: theme.spacing.sm,
      paddingRight: theme.spacing.md,
    },
  });
  return styles;
}
