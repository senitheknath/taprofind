import React, { useCallback, useMemo } from 'react';
import { FlatList, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { Category } from '@/domain/types';
import { useTheme, type Theme } from '@/theme/useTheme';
import { CategoryTile } from './CategoryTile';

export interface CategoryGridProps {
  categories: Category[];
  onSelectCategory: (category: Category) => void;
  scrollable?: boolean;
  compact?: boolean;
  showBadges?: boolean;
}

export const CategoryGrid = React.memo(function CategoryGrid({
  categories,
  onSelectCategory,
  scrollable = false,
  compact = false,
  showBadges = false,
}: CategoryGridProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const numColumns = width >= 600 ? 4 : compact && width >= 360 ? 4 : width < 340 ? 2 : 3;
  const styles = useMemo(() => createStyles(theme), [theme]);

  const rows = useMemo(() => {
    const chunked: Category[][] = [];
    for (let i = 0; i < categories.length; i += numColumns) {
      chunked.push(categories.slice(i, i + numColumns));
    }
    return chunked;
  }, [categories, numColumns]);

  const renderTile = useCallback(
    ({ item }: { item: Category }) => (
      <CategoryTile
        category={item}
        onPress={onSelectCategory}
        compact={compact}
        showBadge={showBadges}
      />
    ),
    [compact, onSelectCategory, showBadges],
  );

  if (scrollable) {
    return (
      <FlatList
        key={numColumns}
        data={categories}
        keyExtractor={(item) => item.id}
        numColumns={numColumns}
        renderItem={renderTile}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    );
  }

  return (
    <View style={styles.staticContainer}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.staticRow}>
          {row.map((category) => (
            <CategoryTile
              key={category.id}
              category={category}
              onPress={onSelectCategory}
              compact={compact}
              showBadge={showBadges}
            />
          ))}
        </View>
      ))}
    </View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    staticContainer: {
      gap: theme.spacing.sm,
    },
    staticRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    columnWrapper: {
      gap: theme.spacing.sm,
    },
    listContent: {
      padding: theme.spacing.lg,
      gap: theme.spacing.sm,
    },
  });
  return styles;
}
