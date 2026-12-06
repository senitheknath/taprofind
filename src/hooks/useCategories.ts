import { localize } from '@/domain/public';
import type { Category } from '@/domain/types';
import { usePreferencesStore } from '@/store/preferences';
import { useBootstrap } from './useBootstrap';
export function useCategories() {
  const result = useBootstrap();
  const language = usePreferencesStore((s) => s.selectedLanguage);
  const data: Category[] | undefined = result.data?.data.categories.map((entry) => ({
    id: entry.id, name: localize(entry.name, language), fullTitle: localize(entry.fullTitle, language),
    guideCount: (language === 'si' ? entry.guideCounts.si : language === 'ta' ? entry.guideCounts.ta : entry.guideCounts.en), iconName: entry.iconName,
    featured: entry.featured,
    subFilters: entry.subFilters.map((filter) => ({ id: filter.id, label: localize(filter.label, language) })),
  }));
  return { ...result, resource: result.data, data };
}
export function useHomeCategories() {
  const result = useCategories();
  const ids = new Set(result.resource?.data.categories.filter((entry) => entry.featured).map((entry) => entry.id));
  return { ...result, data: result.data?.filter((entry) => ids.has(entry.id)) };
}
export function useCategory(id: string) {
  const result = useCategories();
  return { ...result, data: result.data?.find((entry) => entry.id === id) ?? null };
}
