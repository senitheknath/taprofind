import React, { useMemo } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Chip } from '@/components/ui/Chip';
import { useStrings } from '@/content/useStrings';
import type { NewsCategoryKey } from '@/domain/news';
import { useTheme, type Theme } from '@/theme/useTheme';

export interface NewsCategoryFilterProps {
  availableCategories: readonly Exclude<NewsCategoryKey, 'all'>[];
  selected: NewsCategoryKey;
  onSelect: (category: NewsCategoryKey) => void;
}

/**
 * Horizontally scrollable News.lk category chips.
 * Only renders categories that have articles in the current feed (plus "All").
 */
export const NewsCategoryFilter = React.memo(function NewsCategoryFilter({
  availableCategories,
  selected,
  onSelect,
}: NewsCategoryFilterProps) {
  const theme = useTheme();
  const strings = useStrings();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const categoryLabels = useMemo(
    () => new Map<string, string>(Object.entries(strings.news.categories)),
    [strings.news.categories],
  );

  if (availableCategories.length === 0) return null;

  return (
    <ScrollView
      horizontal
      style={styles.strip}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      <Chip
        label={strings.news.categories.all}
        selected={selected === 'all'}
        onPress={() => onSelect('all')}
      />
      {availableCategories.map((cat) => (
        <Chip
          key={cat}
          label={categoryLabels.get(cat) ?? cat}
          selected={selected === cat}
          onPress={() => onSelect(cat)}
        />
      ))}
    </ScrollView>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    strip: {
      flexGrow: 0,
      flexShrink: 0,
    },
    row: {
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.xs,
    },
  });
  return styles;
}
