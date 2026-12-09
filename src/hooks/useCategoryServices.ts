import type { CatalogSortDirection } from '@/domain/types';
import { usePreferencesStore } from '@/store/preferences';
import { useCatalog } from './useCatalog';
export function useCategoryServices(categoryId: string, filterId = 'all', sortDir: CatalogSortDirection = 'asc') {
  const locale = usePreferencesStore((s) => s.selectedLanguage);
  return useCatalog({ locale, categoryId, subCategoryTag: filterId, sortDir }, !!categoryId);
}
