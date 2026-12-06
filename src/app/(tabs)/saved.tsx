import React, { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ResultCard } from '@/components/features/ResultCard';
import { AppHeader } from '@/components/ui/AppHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { PageFooter } from '@/components/ui/PageFooter';
import { usePageStyles } from '@/components/ui/Screen';
import { useSidebar } from '@/components/ui/SidebarNav';
import { useStrings } from '@/content/useStrings';
import { useOpenService } from '@/hooks/useOpenService';
import { useSaved } from '@/hooks/useSaved';
import { useAuth } from '@/services/auth/AuthProvider';
import { useTheme, type Theme } from '@/theme/useTheme';

/**
 * Apple + Uber inspired Saved Guides tab: large left-aligned title,
 * optional sign-in prompt card for guest users, and saved service cards with quick remove.
 */
export default function SavedScreen() {
  const t = useStrings();
  const s = usePageStyles();
  const theme = useTheme();
  const router = useRouter();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const sidebar = useSidebar();
  const { user } = useAuth();
  const result = useSaved();
  const open = useOpenService();

  if (!user) {
    return (
      <View style={s.screen}>
        <AppHeader
          variant="large"
          hairline={false}
          title={t.saved.headerTitle}
          onMenuPress={sidebar?.openSidebar}
        />
        <View style={s.body}>
          <Card style={styles.guestCard}>
            <View style={styles.guestIconCircle}>
              <Icon name="Bookmark" size={theme.sizes.iconLg} color={theme.colors.actionPrimary} />
            </View>
            <Text style={styles.guestTitle}>{t.saved.headerTitle}</Text>
            <Text style={styles.guestBody}>{t.auth.guestPromptSaved}</Text>
            <Button
              label={t.auth.googleButton}
              iconName="User"
              pill
              onPress={() => router.push('/login')}
            />
          </Card>
        </View>
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <AppHeader
        variant="large"
        hairline={false}
        title={t.saved.headerTitle}
        onMenuPress={sidebar?.openSidebar}
      />
      <FlatList
        data={result.items}
        keyExtractor={(item) => item.catalogId}
        contentContainerStyle={s.body}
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
          <>
            <DataState
              loading={result.isPending}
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
          </>
        }
        ListEmptyComponent={result.isSuccess ? <DataState message={t.data.savedEmpty} /> : undefined}
        ListFooterComponent={
          <PageFooter
            more={!!result.hasNextPage}
            loading={result.isFetchingNextPage}
            error={result.isFetchNextPageError ? result.error : undefined}
            onMore={() => result.fetchNextPage({ cancelRefetch: false })}
          />
        }
        renderItem={({ item }) => (
          <View style={styles.savedItemWrap}>
            <ResultCard
              item={{
                id: item.catalogId,
                locale: item.locale,
                type: item.kind,
                categoryId: item.categoryId,
                title: item.title,
                agency: item.agencyName,
                description: item.summary,
                sourceDomain: item.sourceDomain,
                sourceUrl: item.sourceUrl,
                verifiedDate: item.lastVerified || undefined,
              }}
              onPress={open}
            />
            <View style={styles.removeRow}>
              <Button
                label={t.data.remove}
                variant="danger"
                pill
                size="sm"
                disabled={result.remove.isPending}
                onPress={() => result.remove.mutate(item.catalogId)}
              />
            </View>
          </View>
        )}
      />
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    guestCard: {
      gap: theme.spacing.md,
      alignItems: 'center',
      padding: theme.spacing['2xl'],
    },
    guestIconCircle: {
      width: theme.sizes.avatarLg,
      height: theme.sizes.avatarLg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brandBlueTint9,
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
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    savedItemWrap: {
      gap: theme.spacing.xs,
    },
    removeRow: {
      alignSelf: 'flex-end',
      minWidth: 120,
    },
  });
  return styles;
}
