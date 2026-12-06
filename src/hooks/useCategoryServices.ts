import { usePreferencesStore } from '@/store/preferences';
import { useCatalog } from './useCatalog';
export function useCategoryServices(categoryId: string, filterId = 'all') {
  const locale = usePreferencesStore((s) => s.selectedLanguage);
  return useCatalog({ locale, categoryId, subCategoryTag: filterId }, !!categoryId);
}
