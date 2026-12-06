import React, { useCallback, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CategoryGrid } from '@/components/features/CategoryGrid';
import { AppHeader } from '@/components/ui/AppHeader';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useSidebar } from '@/components/ui/SidebarNav';
import { useStrings } from '@/content/useStrings';
import type { Category } from '@/domain/types';
import { useCategories } from '@/hooks/useCategories';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

/**
 * Uber Services + Apple Directory screen (Ref Img 3):
 * Large bold left-aligned "Services" header, grouped "Essential services"
 * tiles with Popular badges, and full directory grid below a subtle divider.
 */
export default function CategoriesScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const sidebar = useSidebar();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const result = useCategories();
  const categories = useMemo(() => result.data ?? [], [result.data]);
  const featured = useMemo(() => categories.filter((c) => c.featured), [categories]);
  const remaining = useMemo(() => categories.filter((c) => !c.featured), [categories]);

  const handleSelectCategory = useCallback(
    (category: Category) => {
      router.push({ pathname: '/category/[id]', params: { id: category.id } });
    },
    [router],
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <AppHeader
        variant="large"
        hairline={false}
        title={strings.categories.headerTitle}
        onMenuPress={sidebar?.openSidebar}
        rightSlot={
          <Pressable
            onPress={() => {
              haptics.selection();
              router.navigate('/(tabs)/search');
            }}
            accessibilityRole="button"
            accessibilityLabel={strings.tabs.search}
            style={({ pressed }) => [styles.searchBtn, pressed && styles.pressed]}
          >
            <Icon name="Search" size={theme.sizes.iconMd} color={theme.colors.textPrimary} />
          </Pressable>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <DataState
          loading={result.isPending}
          error={result.error}
          onRetry={result.refresh}
          offline={result.resource?.offline}
          empty={result.isSuccess && !categories.length}
        />

        {featured.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title={strings.categories.popularServicesTitle} />
            <CategoryGrid
              categories={featured}
              onSelectCategory={handleSelectCategory}
              showBadges
            />
          </View>
        ) : null}

        {featured.length > 0 && remaining.length > 0 ? <View style={styles.sectionDivider} /> : null}

        {remaining.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title={strings.categories.allTitle} />
            <CategoryGrid
              categories={remaining}
              onSelectCategory={handleSelectCategory}
              compact
            />
          </View>
        ) : null}

        {!featured.length && categories.length > 0 ? (
          <View style={styles.section}>
            <CategoryGrid categories={categories} onSelectCategory={handleSelectCategory} />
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
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing['2xl'],
      gap: theme.spacing.lg,
    },
    section: {
      gap: theme.spacing.sm,
    },
    sectionDivider: {
      height: theme.spacing.xs,
      backgroundColor: theme.colors.bgField,
      marginHorizontal: -theme.spacing.lg,
    },
    searchBtn: {
      minWidth: theme.spacing.tapMin,
      minHeight: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgField,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: {
      backgroundColor: theme.colors.bgHover,
    },
  });
  return styles;
}
