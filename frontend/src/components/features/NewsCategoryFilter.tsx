import React, { useMemo } from 'react';
import { Chip } from '@/components/ui/Chip';
import { useStrings } from '@/content/useStrings';
import type { NewsCategoryKey } from '@/domain/news';

export interface NewsCategoryFilterProps {
  availableCategories: readonly Exclude<NewsCategoryKey, 'all'>[];
  selected: NewsCategoryKey;
  onSelect: (category: NewsCategoryKey) => void;
}

export const NewsCategoryFilter = React.memo(function NewsCategoryFilter({
  availableCategories,
  selected,
  onSelect,
}: NewsCategoryFilterProps) {
  const strings = useStrings();

  const categoryLabels = useMemo(
    () => new Map<string, string>(Object.entries(strings.news.categories)),
    [strings.news.categories],
  );

  if (availableCategories.length === 0) return null;

  return (
    <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 py-1">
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
    </div>
  );
});
