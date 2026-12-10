import type { Category } from '@/domain/types';
import type { CatalogEntry } from '@/domain/public';
export const TEST_CATEGORIES: Category[] = [
  { id: 'identity', name: 'Identity test category', guideCount: 1, iconName: 'FileText' },
  { id: 'education', name: 'Education test category', guideCount: 0, iconName: 'FileText' },
];
export const TEST_CATALOG: CatalogEntry = {
  catalogId: 'gd_fixture_en', serviceId: 'gd_fixture', slug: 'fixture', locale: 'en', kind: 'guide', action: 'apply',
  categoryId: 'identity', subCategoryTag: '', title: 'Fixture guide', summary: 'Test-only summary', agencyName: 'Fixture agency',
  sourceDomain: 'gov.lk', sourceUrl: 'https://gov.lk/', lastVerified: '2026-12-01', confidence: 'official_confirmed',
  sortTitle: 'fixture guide', searchKeys: ['fixture'], visibility: 'published', sourceVersion: 1,
};
