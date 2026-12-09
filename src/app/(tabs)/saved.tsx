import React, { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Button } from '@/components/ui/Button';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { PageFooter } from '@/components/ui/PageFooter';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatString } from '@/content/format';
import { useStrings } from '@/content/useStrings';
import { isIsoDateString } from '@/domain/verification';
import { useOpenService } from '@/hooks/useOpenService';
import { useSaved } from '@/hooks/useSaved';
import { useAuth } from '@/services/auth/AuthProvider';
import { useTheme, type Theme } from '@/theme/useTheme';
import { resolveCategoryIcon } from '@/utils/categoryVisuals';
import { haptics } from '@/utils/haptics';

/**
 * Taprofind Saved Screen matching reference design:
 * - Large bold "Saved" header on soft grey canvas
 * - White rounded saved guide cards with soft blue circle category icon and one-tap bookmark toggle
 */
export default function SavedScreen() {
  const t = useStrings();
  const theme = useTheme();
  const router = useRouter();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { user } = useAuth();
  const result = useSaved();
  const open = useOpenService();

  if (!user) {
    return (
      <View style={styles.screen}>
        <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
        <SafeAreaView edges={['top']} style={styles.safeArea}>
          <View style={styles.headerBlock}>
            <Text accessibilityRole="header" style={styles.pageTitle}>
              {t.tabs.saved}
            </Text>
          </View>
          <View style={styles.guestWrap}>
            <View style={styles.guestCard}>
              <View style={styles.guestIconCircle}>
                <Icon
                  name="Bookmark"
                  size={theme.sizes.iconLg}
                  color={theme.colors.actionPrimary}
                />
              </View>
              <Text style={styles.guestTitle}>{t.saved.headerTitle}</Text>
              <Text style={styles.guestBody}>{t.auth.guestPromptSaved}</Text>
              <Button
                label={t.auth.googleButton}
                iconName="User"
                pill
                onPress={() => router.push('/(onboarding)/welcome')}
              />
            </View>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.headerBlock}>
          <Text accessibilityRole="header" style={styles.pageTitle}>
            {t.tabs.saved}
          </Text>
        </View>

        <FlatList
          data={result.items}
          keyExtractor={(item) => item.catalogId}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshing={result.isRefetching}
          onRefresh={() => {
            void result.refresh().catch(() => undefined);
          }}
          onEndReached={() => {
            if (result.hasNextPage && !result.isFetching) {
              void result.fetchNextPage({ cancelRefetch: false });
            }
          }}
          ListHeaderComponent={
            <View style={styles.headerStack}>
              <DataState
                error={result.error}
                offline={result.offline}
                onRetry={result.refresh}
              />
              <DataState
                error={result.remove.error}
                onRetry={() => {
                  if (result.remove.variables) result.remove.mutate(result.remove.variables);
                }}
              />
              {result.isPending ? (
                <View style={styles.skeletonStack}>
                  <View style={styles.skeletonCard}>
                    <Skeleton width="60%" height={18} />
                    <Skeleton width="45%" height={14} />
                  </View>
                  <View style={styles.skeletonCard}>
                    <Skeleton width="55%" height={18} />
                    <Skeleton width="40%" height={14} />
                  </View>
                </View>
              ) : result.items.length > 0 ? (
                <Text style={styles.sectionTitle}>{t.saved.headerTitle}</Text>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            result.isSuccess ? <DataState message={t.data.savedEmpty} /> : undefined
          }
          ListFooterComponent={
            <PageFooter
              more={!!result.hasNextPage}
              loading={result.isFetchingNextPage}
              error={result.isFetchNextPageError ? result.error : undefined}
              onMore={() => result.fetchNextPage({ cancelRefetch: false })}
            />
          }
          renderItem={({ item }) => {
            const iconName = resolveCategoryIcon(item.categoryId);
            const verifiedBadge = isIsoDateString(item.lastVerified)
              ? formatString(t.guide.verifiedDateLabel, { date: item.lastVerified })
              : undefined;
            const subtitle = [item.agencyName || item.sourceDomain, verifiedBadge]
              .filter(Boolean)
              .join(' · ');

            return (
              <View style={styles.savedCard}>
                <Pressable
                  onPress={() => {
                    haptics.selection();
                    open({
                      id: item.catalogId,
                      locale: item.locale,
                      type: item.kind,
                      categoryId: item.categoryId,
                      title: item.title,
                      agency: item.agencyName,
                      description: item.summary,
                      sourceDomain: item.sourceDomain,
                      sourceUrl: item.sourceUrl,
                      verifiedDate: isIsoDateString(item.lastVerified) ? item.lastVerified : undefined,
                    });
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}, ${item.agencyName}`}
                  style={({ pressed }) => [styles.savedCardMain, pressed && styles.pressed]}
                >
                  <View style={styles.iconCircle}>
                    <Icon
                      name={iconName}
                      size={theme.sizes.iconMd}
                      color={theme.colors.actionPrimary}
                    />
                  </View>
                  <View style={styles.cardCopy}>
                    <Text numberOfLines={2} style={styles.cardTitle}>
                      {item.title}
                    </Text>
                    {subtitle ? (
                      <Text numberOfLines={1} style={styles.cardSubtitle}>
                        {subtitle}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => {
                    haptics.selection();
                    result.remove.mutate(item.catalogId);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${t.data.remove} ${item.title}`}
                  disabled={result.remove.isPending}
                  style={({ pressed }) => [styles.bookmarkBtn, pressed && styles.pressed]}
                >
                  <Icon
                    name="Bookmark"
                    size={theme.sizes.iconMd}
                    color={theme.colors.actionPrimary}
                    strokeWidth={2.2}
                  />
                </Pressable>
              </View>
            );
          }}
        />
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
    headerBlock: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.md,
    },
    pageTitle: {
      ...theme.typography.largeTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    listContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing['3xl'],
      gap: theme.spacing.md,
    },
    headerStack: {
      gap: theme.spacing.md,
    },
    sectionTitle: {
      ...theme.typography.screenTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    skeletonStack: {
      gap: theme.spacing.md,
    },
    skeletonCard: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      padding: theme.spacing.lg,
      gap: theme.spacing.sm,
    },
    savedCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      paddingLeft: theme.spacing.lg,
      paddingRight: theme.spacing.sm,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.sm,
    },
    savedCardMain: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: theme.spacing.tapMin,
    },
    iconCircle: {
      width: theme.sizes.avatarLg - theme.spacing.xs,
      height: theme.sizes.avatarLg - theme.spacing.xs,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardCopy: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    cardTitle: {
      ...theme.typography.cardTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    cardSubtitle: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
    },
    bookmarkBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    guestWrap: {
      paddingHorizontal: theme.spacing.lg,
    },
    guestCard: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing['2xl'],
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    guestIconCircle: {
      width: theme.sizes.avatarLg,
      height: theme.sizes.avatarLg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    guestTitle: {
      ...theme.typography.screenTitle,
      color: theme.colors.textPrimary,
      textAlign: 'center',
    },
    guestBody: {
      ...theme.typography.body,
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}
