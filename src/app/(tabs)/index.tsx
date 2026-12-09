import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { HomeSkylineHeader } from '@/components/features/HomeSkylineHeader';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Chip } from '@/components/ui/Chip';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { SegmentedControl, type SegmentOption } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatString } from '@/content/format';
import type { AppStrings } from '@/content/strings';
import { useStrings } from '@/content/useStrings';
import type { EmergencyNumber, LanguageCode } from '@/domain/types';
import { getVerifiedDate } from '@/domain/verification';
import { useBootstrap } from '@/hooks/useBootstrap';
import { useCatalog } from '@/hooks/useCatalog';
import { useCategories } from '@/hooks/useCategories';
import { useCitizenSearch } from '@/hooks/useCitizenSearch';
import { useEmergencyNumbers } from '@/hooks/useEmergencyNumbers';
import { useLifeEvents } from '@/hooks/useLifeEvents';
import { useOpenService } from '@/hooks/useOpenService';
import { useRecentSearches } from '@/hooks/useSearch';
import { toServiceItem } from '@/repositories/catalogRepository';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme, type Theme } from '@/theme/useTheme';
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

/**
 * Taprofind Home Screen:
 * - Full-bleed Sri Lankan skyline header + citizen greeting bar
 * - Bold 2-line hero heading + rounded search box with search/filter entry
 * - Horizontal category pill strip
 * - Popular guides section with validated verification metadata
 * - Horizontal recent searches / citizen topics strip & emergency helplines
 */
export default function HomeScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const { user } = useAuth();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { openResults } = useCitizenSearch();
  const openService = useOpenService();

  const selectedLanguage = usePreferencesStore((s) => s.selectedLanguage);
  const setSelectedLanguage = usePreferencesStore((s) => s.setSelectedLanguage);

  const [query, setQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [languageSheetOpen, setLanguageSheetOpen] = useState(false);

  const bootstrap = useBootstrap();
  const { data: categories = [] } = useCategories();
  const { data: lifeEvents = [] } = useLifeEvents();
  const { data: emergencyNumbers = [] } = useEmergencyNumbers();
  const { data: recentSearches = [] } = useRecentSearches();

  const catalog = useCatalog({
    locale: selectedLanguage,
    kind: 'guide',
    categoryId: selectedCategoryId === 'all' ? undefined : selectedCategoryId,
  });

  const popularGuides = useMemo(() => catalog.items.slice(0, 6), [catalog.items]);
  const quickHorizontalItems = useMemo(() => {
    if (recentSearches.length > 0) {
      return recentSearches.slice(0, 5).map((item) => ({
        id: `recent-${item.id}`,
        title: item.query,
        query: item.query,
        icon: resolveCategoryIcon(item.query, 'Clock'),
      }));
    }
    return lifeEvents.slice(0, 5).map((event) => ({
      id: `life-${event.id}`,
      title: event.label,
      query: event.query,
      icon: resolveCategoryIcon(event.id, 'FileText'),
    }));
  }, [recentSearches, lifeEvents]);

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

  const handleSubmitSearch = useCallback(() => {
    if (openResults(query)) {
      setQuery('');
      return;
    }
    if (!query.trim()) {
      router.navigate('/(tabs)/search');
    }
  }, [query, openResults, router]);

  const handleRefresh = useCallback(() => {
    void Promise.all([
      bootstrap.refresh().catch(() => undefined),
      catalog.refresh().catch(() => undefined),
    ]);
  }, [bootstrap, catalog]);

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
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={(bootstrap.isFetching && !bootstrap.isPending) || catalog.isRefetching}
            onRefresh={handleRefresh}
            tintColor={theme.colors.actionPrimary}
            colors={[theme.colors.actionPrimary]}
          />
        }
      >
        {/* Full-bleed Sri Lankan skyline header + Citizen Greeting Bar */}
        <HomeSkylineHeader
          initials={initials}
          greeting={greeting}
          displayName={displayName}
          avatarA11y={strings.header.avatarA11y}
          languageA11y={strings.header.languagePillA11y}
          onPressProfile={() => {
            haptics.selection();
            router.navigate('/(tabs)/more');
          }}
          onPressLanguage={() => {
            haptics.selection();
            setLanguageSheetOpen(true);
          }}
        />

        <View style={styles.bodyContent}>
          {/* Hero Question Title */}
          <Text accessibilityRole="header" style={styles.heroHeading}>
            {strings.home.heroQuestion}
          </Text>

          {/* White Search Box with Trailing Search/Filter Entry */}
          <View style={styles.searchCard}>
            <Pressable
              onPress={() => {
                haptics.selection();
                if (!openResults(query)) router.navigate('/(tabs)/search');
                else setQuery('');
              }}
              accessibilityRole="button"
              accessibilityLabel={strings.header.openSearchA11y}
              style={styles.searchLeadingBtn}
            >
              <Icon name="Search" size={theme.sizes.iconMd} color={theme.colors.textMuted} />
            </Pressable>
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={handleSubmitSearch}
              placeholder={strings.header.searchPlaceholder}
              placeholderTextColor={theme.colors.textMuted}
              keyboardAppearance={theme.mode}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              maxLength={MAX_QUERY_LENGTH}
              accessibilityLabel={strings.header.searchPlaceholder}
              style={styles.searchInput}
            />
            <Pressable
              onPress={() => {
                haptics.selection();
                router.navigate('/(tabs)/search');
              }}
              accessibilityRole="button"
              accessibilityLabel={strings.header.openSearchA11y}
              style={({ pressed }) => [styles.searchFilterBtn, pressed && styles.pressed]}
            >
              <Icon name="Sliders" size={theme.sizes.iconSm} color={theme.colors.textPrimary} />
            </Pressable>
          </View>

          {/* Category Filter Pills Row */}
          {categories.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryPillsRow}
            >
              <Chip
                label={strings.search.filters.all}
                selected={selectedCategoryId === 'all'}
                onPress={() => setSelectedCategoryId('all')}
              />
              {categories.map((category) => (
                <Chip
                  key={category.id}
                  label={category.name}
                  iconName={resolveCategoryIcon(category.id, category.iconName)}
                  selected={selectedCategoryId === category.id}
                  onPress={() => setSelectedCategoryId(category.id)}
                />
              ))}
            </ScrollView>
          ) : null}

          <DataState
            error={bootstrap.error ?? catalog.error}
            onRetry={handleRefresh}
            offline={bootstrap.data?.offline || catalog.offline}
          />

          {/* Popular Guides Section */}
          <View style={styles.sectionHeaderRow}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {strings.home.allGuides}
            </Text>
            <Pressable
              onPress={() => {
                haptics.selection();
                router.navigate('/(tabs)/categories');
              }}
              accessibilityRole="button"
              accessibilityLabel={strings.home.seeAll}
              style={({ pressed }) => [styles.seeAllPill, pressed && styles.pressed]}
            >
              <Text maxFontSizeMultiplier={1.2} style={styles.seeAllText}>
                {strings.home.seeAll}
              </Text>
            </Pressable>
          </View>

          {catalog.isPending || bootstrap.isPending ? (
            <View style={styles.cardsStack}>
              <View style={styles.whiteCard}>
                <Skeleton width="65%" height={18} />
                <Skeleton width="90%" height={14} />
                <Skeleton width="40%" height={12} />
              </View>
              <View style={styles.whiteCard}>
                <Skeleton width="55%" height={18} />
                <Skeleton width="85%" height={14} />
                <Skeleton width="35%" height={12} />
              </View>
            </View>
          ) : popularGuides.length > 0 ? (
            <View style={styles.cardsStack}>
              {popularGuides.map((entry) => {
                const service = toServiceItem(entry);
                const iconName = resolveCategoryIcon(entry.categoryId);
                const verifiedDate = getVerifiedDate(entry.confidence, entry.lastVerified);
                return (
                  <Pressable
                    key={entry.catalogId}
                    onPress={() => {
                      haptics.selection();
                      openService(service);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${entry.title}, ${entry.agencyName}`}
                    style={({ pressed }) => [styles.guideCard, pressed && styles.pressedCard]}
                  >
                    <View style={styles.guideIconCircle}>
                      <Icon
                        name={iconName}
                        size={theme.sizes.iconMd}
                        color={theme.colors.actionPrimary}
                      />
                    </View>
                    <View style={styles.guideCardBody}>
                      <Text numberOfLines={2} style={styles.cardTitle}>
                        {entry.title}
                      </Text>
                      {entry.summary ? (
                        <Text numberOfLines={2} style={styles.cardSummary}>
                          {entry.summary}
                        </Text>
                      ) : null}
                      <View style={styles.metaRow}>
                        <Icon
                          name={verifiedDate ? 'Shield' : 'Info'}
                          size={theme.sizes.iconXs}
                          color={verifiedDate ? theme.colors.actionPrimary : theme.colors.textMuted}
                        />
                        <Text numberOfLines={1} style={styles.metaText}>
                          {verifiedDate
                            ? formatString(strings.guide.verifiedDateLabel, { date: verifiedDate })
                            : entry.agencyName || entry.sourceDomain}
                        </Text>
                      </View>
                    </View>
                    <Icon
                      name="ChevronRight"
                      size={theme.sizes.iconSm}
                      color={theme.colors.textMuted}
                    />
                  </Pressable>
                );
              })}
            </View>
          ) : catalog.isSuccess ? (
            <DataState empty />
          ) : null}

          {/* Horizontal Recently Viewed / Citizen Topics Strip */}
          {quickHorizontalItems.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>
                {recentSearches.length > 0 ? strings.home.recentTitle : strings.home.lifeEventsTitle}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalCardsRow}
              >
                {quickHorizontalItems.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      haptics.selection();
                      openResults(item.query);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={item.title}
                    style={({ pressed }) => [styles.compactCard, pressed && styles.pressedCard]}
                  >
                    <View style={styles.compactIconCircle}>
                      <Icon
                        name={item.icon}
                        size={theme.sizes.iconSm}
                        color={theme.colors.actionPrimary}
                      />
                    </View>
                    <Text numberOfLines={2} style={styles.compactCardTitle}>
                      {item.title}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* Emergency Helplines */}
          {emergencyNumbers.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>
                {strings.home.emergencyTitle}
              </Text>
              <View style={styles.emergencyRow}>
                {emergencyNumbers.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      haptics.medium();
                      handleEmergencyPress(item);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.number} ${item.label}`}
                    style={({ pressed }) => [styles.emergencyCard, pressed && styles.pressedCard]}
                  >
                    <View
                      style={[
                        styles.emergencyIconCircle,
                        item.variant === 'police' && styles.emergencyDangerCircle,
                      ]}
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
                    </View>
                    <Text
                      maxFontSizeMultiplier={1.2}
                      style={[
                        styles.emergencyNumber,
                        item.variant === 'police' && styles.emergencyDangerText,
                      ]}
                    >
                      {item.number}
                    </Text>
                    <Text numberOfLines={1} style={styles.emergencyLabel}>
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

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
        <Text style={styles.sheetCaption}>{strings.more.languageCaption}</Text>
      </BottomSheet>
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
      paddingBottom: theme.spacing['3xl'],
    },
    bodyContent: {
      paddingHorizontal: theme.spacing.lg,
      marginTop: -theme.spacing.md,
      gap: theme.spacing.lg,
    },
    heroHeading: {
      ...theme.typography.largeTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    searchCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.lg + theme.spacing.xxs,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      paddingLeft: theme.spacing.sm,
      paddingRight: theme.spacing.sm,
      minHeight: theme.spacing.tapMin + theme.spacing.sm,
      gap: theme.spacing.xs,
    },
    searchLeadingBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      alignItems: 'center',
      justifyContent: 'center',
    },
    searchInput: {
      flex: 1,
      minHeight: theme.spacing.tapMin,
      ...theme.typography.body,
      color: theme.colors.textPrimary,
    },
    searchFilterBtn: {
      width: theme.sizes.iconBox,
      height: theme.sizes.iconBox,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.bgField,
      alignItems: 'center',
      justifyContent: 'center',
    },
    categoryPillsRow: {
      gap: theme.spacing.sm,
      paddingRight: theme.spacing.md,
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
    },
    sectionTitle: {
      ...theme.typography.screenTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    seeAllPill: {
      minHeight: theme.sizes.iconBox,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgSurface,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    seeAllText: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textLink,
    },
    cardsStack: {
      gap: theme.spacing.md,
    },
    whiteCard: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    guideCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    guideIconCircle: {
      width: theme.sizes.avatarLg - theme.spacing.xs,
      height: theme.sizes.avatarLg - theme.spacing.xs,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    guideCardBody: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    cardTitle: {
      ...theme.typography.cardTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    cardSummary: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      paddingTop: theme.spacing.xxs,
    },
    metaText: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      flex: 1,
    },
    sectionBlock: {
      gap: theme.spacing.md,
    },
    horizontalCardsRow: {
      gap: theme.spacing.md,
      paddingRight: theme.spacing.md,
    },
    compactCard: {
      width: 196,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing.md,
      gap: theme.spacing.md,
      minHeight: theme.sizes.emergencyMinHeight,
    },
    compactIconCircle: {
      width: theme.sizes.iconBox,
      height: theme.sizes.iconBox,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    compactCardTitle: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
      flex: 1,
    },
    emergencyRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    emergencyCard: {
      flex: 1,
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing.md,
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    emergencyIconCircle: {
      width: theme.sizes.avatarSm,
      height: theme.sizes.avatarSm,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emergencyDangerCircle: {
      backgroundColor: theme.colors.semanticDangerBg,
    },
    emergencyNumber: {
      ...theme.typography.screenTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    emergencyDangerText: {
      color: theme.colors.semanticDanger,
    },
    emergencyLabel: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
    sheetCaption: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
      paddingBottom: theme.spacing.sm,
    },
    pressed: {
      opacity: 0.72,
    },
    pressedCard: {
      opacity: 0.85,
    },
  });
  return styles;
}
