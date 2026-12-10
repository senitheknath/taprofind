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
 * - Horizontal recent searches / citizen topics strip
 */
export default function HomeScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const { user } = useAuth();
  const styles = useMemo(() => createStyles(theme), [theme]);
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
    void bootstrap.refresh().catch(() => undefined);
  }, [bootstrap]);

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
            refreshing={bootstrap.isFetching && !bootstrap.isPending}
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
                selected
                onPress={() => router.navigate('/(tabs)/categories')}
              />
              {categories.map((category) => (
                <Chip
                  key={category.id}
                  label={category.name}
                  iconName={resolveCategoryIcon(category.id, category.iconName)}
                  onPress={() =>
                    router.push({ pathname: '/category/[id]', params: { id: category.id } })
                  }
                />
              ))}
            </ScrollView>
          ) : null}

          <DataState
            error={bootstrap.error}
            onRetry={handleRefresh}
            offline={bootstrap.data?.offline}
          />

          {/* Horizontal Recently Viewed Guides / Citizen Topics Strip */}
          {quickHorizontalItems.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>
                {recentGuides.length > 0 ? strings.home.recentTitle : strings.home.lifeEventsTitle}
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
                      if (item.catalogId) {
                        router.push({ pathname: '/guide/[id]', params: { id: item.catalogId } });
                      } else if (item.query) {
                        openResults(item.query);
                      }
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

          {/* Latest Government News (Mobile-only; hidden on Web) */}
          <HomeNewsSection />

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
    sectionTitle: {
      ...theme.typography.screenTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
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
