import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { queryClient } from '@/cache/queryClient';
import { clearRecentSearches } from '@/cache/recentSearches';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { useStrings } from '@/content/useStrings';
import type { RecentSearch } from '@/domain/types';
import { GUEST_SCOPE } from '@/hooks/useBootstrap';
import { useCitizenSearch } from '@/hooks/useCitizenSearch';
import { usePopularSearches, useRecentSearches } from '@/hooks/useSearch';
import { useAuth } from '@/services/auth/AuthProvider';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { MAX_QUERY_LENGTH } from '@/utils/sanitizeQuery';

/**
 * Taprofind Search Screen:
 * - Rounded search input with leading magnifying glass, submit control & localized Cancel button
 * - Hairline-divided Recent searches with Clock icons and localized Clear action
 * - Suggested topic white pill chips with trending icons
 */
export default function SearchScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const { user } = useAuth();
  const scope = user?.uid ?? GUEST_SCOPE;
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [queryText, setQueryText] = useState('');
  const [tooShort, setTooShort] = useState(false);

  const { data: recentSearches = [] } = useRecentSearches();
  const suggestions = usePopularSearches();
  const popularSearches = suggestions.data ?? [];

  const { openResults } = useCitizenSearch();

  const handleSubmit = useCallback(() => {
    const submitted = openResults(queryText);
    if (!submitted && queryText.trim().length > 0) {
      setTooShort(true);
      return;
    }
    setTooShort(false);
  }, [openResults, queryText]);

  const handleCancel = useCallback(() => {
    haptics.selection();
    setTooShort(false);
    if (queryText) {
      setQueryText('');
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.navigate('/(tabs)');
  }, [queryText, router]);

  const handleClearRecent = useCallback(() => {
    haptics.selection();
    void clearRecentSearches(scope)
      .then(() => queryClient.invalidateQueries({ queryKey: [scope, 'recent'] }))
      .catch(() => undefined);
  }, [scope]);

  const handleSelectRecent = useCallback(
    (item: RecentSearch) => {
      haptics.selection();
      setTooShort(false);
      openResults(item.query);
    },
    [openResults],
  );

  return (
    <View style={styles.screen}>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Top White Search Input + Cancel Button */}
        <View style={styles.topSearchRow}>
          <View style={styles.searchBox}>
            <Icon name="Search" size={theme.sizes.iconMd} color={theme.colors.actionPrimary} />
            <TextInput
              value={queryText}
              onChangeText={(value) => {
                setQueryText(value);
                if (tooShort) setTooShort(false);
              }}
              onSubmitEditing={handleSubmit}
              placeholder={strings.header.searchPlaceholder}
              placeholderTextColor={theme.colors.textMuted}
              keyboardAppearance={theme.mode}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              maxLength={MAX_QUERY_LENGTH}
              accessibilityLabel={strings.tabs.search}
              style={styles.searchInput}
            />
            {queryText.trim().length > 0 ? (
              <Pressable
                onPress={() => {
                  haptics.selection();
                  handleSubmit();
                }}
                accessibilityRole="button"
                accessibilityLabel={strings.header.submitSearchA11y}
                style={({ pressed }) => [styles.submitBtn, pressed && styles.pressed]}
              >
                <Icon name="ArrowUpRight" size={theme.sizes.iconSm} color={theme.colors.textOnPrimary} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            onPress={handleCancel}
            accessibilityRole="button"
            accessibilityLabel={strings.common.cancel}
            style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
          >
            <Text maxFontSizeMultiplier={1.25} style={styles.cancelText}>
              {strings.common.cancel}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {tooShort ? <DataState message={strings.data.minQuery} /> : null}

          {/* Recent Searches */}
          {recentSearches.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>
                  {strings.search.recentSearchesTitle}
                </Text>
                <Pressable
                  onPress={handleClearRecent}
                  accessibilityRole="button"
                  accessibilityLabel={strings.search.clearRecent}
                  style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
                >
                  <Text maxFontSizeMultiplier={1.2} style={styles.clearText}>
                    {strings.search.clearRecent}
                  </Text>
                </Pressable>
              </View>

              <View>
                {recentSearches.map((item, idx) => (
                  <View key={item.id}>
                    <Pressable
                      onPress={() => handleSelectRecent(item)}
                      accessibilityRole="button"
                      accessibilityLabel={item.query}
                      style={({ pressed }) => [styles.recentRow, pressed && styles.pressed]}
                    >
                      <Icon name="Clock" size={theme.sizes.iconMd} color={theme.colors.textMuted} />
                      <Text numberOfLines={1} style={styles.recentText}>
                        {item.query}
                      </Text>
                    </Pressable>
                    {idx < recentSearches.length - 1 ? <View style={styles.divider} /> : null}
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* Suggested Searches */}
          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {strings.search.popularSearchesTitle}
            </Text>
            <DataState
              loading={suggestions.isPending}
              error={suggestions.error}
              onRetry={suggestions.refresh}
              offline={suggestions.resource?.offline}
              empty={suggestions.isSuccess && !popularSearches.length}
            />
            <View style={styles.suggestedWrap}>
              {popularSearches.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    haptics.selection();
                    openResults(item.query);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  style={({ pressed }) => [styles.suggestedPill, pressed && styles.pressed]}
                >
                  <Icon
                    name="TrendingUp"
                    size={theme.sizes.iconSm}
                    color={theme.colors.actionPrimary}
                  />
                  <Text maxFontSizeMultiplier={1.25} style={styles.suggestedText}>
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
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
    topSearchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.md,
      gap: theme.spacing.md,
    },
    searchBox: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      paddingLeft: theme.spacing.lg,
      paddingRight: theme.spacing.xs,
      minHeight: theme.spacing.tapMin + theme.spacing.xs,
      gap: theme.spacing.sm,
    },
    searchInput: {
      flex: 1,
      minHeight: theme.spacing.tapMin,
      ...theme.typography.body,
      color: theme.colors.textPrimary,
    },
    submitBtn: {
      width: theme.sizes.iconBox,
      height: theme.sizes.iconBox,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.actionPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelBtn: {
      minHeight: theme.spacing.tapMin,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xs,
    },
    cancelText: {
      ...theme.typography.bodyMedium,
      color: theme.colors.textLink,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing['3xl'],
      gap: theme.spacing.xl,
    },
    section: {
      gap: theme.spacing.md,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionTitle: {
      ...theme.typography.screenTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    clearBtn: {
      minHeight: theme.spacing.tapMin,
      justifyContent: 'center',
      paddingLeft: theme.spacing.md,
    },
    clearText: {
      ...theme.typography.agency,
      color: theme.colors.textLink,
    },
    recentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: theme.spacing.tapMin + theme.spacing.xs,
      paddingVertical: theme.spacing.sm,
    },
    recentText: {
      ...theme.typography.body,
      color: theme.colors.textPrimary,
      flex: 1,
    },
    divider: {
      height: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
    },
    suggestedWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    suggestedPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.pill,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      minHeight: theme.spacing.tapMin,
    },
    suggestedText: {
      ...theme.typography.agency,
      color: theme.colors.textPrimary,
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}
