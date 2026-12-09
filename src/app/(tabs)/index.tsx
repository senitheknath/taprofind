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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { SegmentedControl, type SegmentOption } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';
import { useStrings } from '@/content/useStrings';
import type { EmergencyNumber, LanguageCode } from '@/domain/types';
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

function getGreetingPrefix(language: LanguageCode): string {
  const hour = new Date().getHours();
  if (language === 'si') {
    if (hour < 12) return 'සුභ උදෑසනක්';
    if (hour < 18) return 'සුභ දහවලක්';
    return 'සුභ සන්ධ්‍යාවක්';
  }
  if (language === 'ta') {
    if (hour < 12) return 'காலை வணக்கம்';
    if (hour < 18) return 'மதிய வணக்கம்';
    return 'மாலை வணக்கம்';
  }
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Taprofind Home Screen matching reference designs:
 * - Top citizen greeting bar (initials circle, greeting + name, white round language button)
 * - Bold 2-line "What service do you need?" heading
 * - White rounded search box with trailing filter/search button
 * - Horizontal category pill strip (All + categories, solid #00629B active pill)
 * - Popular guides section with white "See all" pill & clean white guide cards
 * - Horizontal "Recently viewed" / citizen topics row & emergency helplines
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
  const greeting = getGreetingPrefix(selectedLanguage);

  const languageOptions: SegmentOption<LanguageCode>[] = useMemo(
    () => [
      { value: 'en', label: strings.more.segments.en },
      { value: 'si', label: strings.more.segments.si },
      { value: 'ta', label: strings.more.segments.ta },
    ],
    [strings],
  );

  const handleSubmitSearch = useCallback(() => {
    if (openResults(query)) setQuery('');
  }, [query, openResults]);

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
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={(bootstrap.isFetching && !bootstrap.isPending) || catalog.isRefetching}
              onRefresh={handleRefresh}
            />
          }
        >
          {/* Top Citizen Greeting Header */}
          <View style={styles.greetingBar}>
            <Pressable
              onPress={() => {
                haptics.selection();
                router.navigate('/(tabs)/more');
              }}
              accessibilityRole="button"
              accessibilityLabel={strings.header.avatarA11y}
              style={({ pressed }) => [styles.userIdentity, pressed && styles.pressed]}
            >
              <View style={styles.avatarCircle}>
                <Text maxFontSizeMultiplier={1.15} style={styles.avatarInitials}>
                  {initials}
                </Text>
              </View>
              <View style={styles.greetingCopy}>
                <Text numberOfLines={1} style={styles.greetingLine}>
                  {greeting}
                </Text>
                <Text numberOfLines={1} style={styles.userName}>
                  {displayName}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => {
                haptics.selection();
                setLanguageSheetOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={strings.header.languagePillA11y}
              style={({ pressed }) => [styles.topCircleBtn, pressed && styles.pressed]}
            >
              <Icon name="Globe" size={theme.sizes.iconMd} color={theme.colors.textPrimary} />
              <View style={styles.topCircleDot} />
            </Pressable>
          </View>

          {/* Hero Question Title */}
          <Text accessibilityRole="header" style={styles.heroHeading}>
            {strings.header.searchPlaceholder}
          </Text>

          {/* White Search Box with Trailing Filter Action */}
          <View style={styles.searchCard}>
            <Icon name="Search" size={theme.sizes.iconMd} color={theme.colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={handleSubmitSearch}
              placeholder={strings.header.searchPlaceholder}
              placeholderTextColor={theme.colors.textMuted}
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
              accessibilityLabel={strings.tabs.search}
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

          {/* Guest Sign-In Card when signed out */}
          {!user ? (
            <View style={styles.whiteCard}>
              <View style={styles.guestCopy}>
                <Text style={styles.cardTitle}>{strings.auth.title}</Text>
                <Text style={styles.cardSummary}>{strings.auth.subtitle}</Text>
              </View>
              <Button
                label={strings.auth.googleButton}
                iconName="User"
                pill
                onPress={() => router.push('/(onboarding)/welcome')}
              />
            </View>
          ) : null}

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

          {catalog.isPending ? (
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
                          name={entry.lastVerified ? 'Clock' : 'Shield'}
                          size={theme.sizes.iconXs}
                          color={theme.colors.textMuted}
                        />
                        <Text numberOfLines={1} style={styles.metaText}>
                          {entry.lastVerified
                            ? `${strings.guide.verified} · ${entry.lastVerified}`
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
          ) : user && catalog.isSuccess ? (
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
        </ScrollView>
      </SafeAreaView>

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
    safeArea: {
      flex: 1,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing['3xl'],
      gap: theme.spacing.lg,
    },
    greetingBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
    },
    userIdentity: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: theme.spacing.tapMin,
    },
    avatarCircle: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitials: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textOnPrimary,
    },
    greetingCopy: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    greetingLine: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
    },
    userName: {
      ...theme.typography.bodyMedium,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    topCircleBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgSurface,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    topCircleDot: {
      position: 'absolute',
      top: 10,
      right: 10,
      width: theme.sizes.dotMd,
      height: theme.sizes.dotMd,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.bgSurface,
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
      paddingLeft: theme.spacing.lg,
      paddingRight: theme.spacing.sm,
      minHeight: theme.spacing.tapMin + theme.spacing.sm,
      gap: theme.spacing.sm,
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
    guestCopy: {
      gap: theme.spacing.xs,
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
