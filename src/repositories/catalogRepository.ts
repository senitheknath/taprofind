import { collection, documentId, getDocsFromServer, limit, orderBy, query, startAfter, where, type QueryConstraint } from '@/services/firebase/firestore';
import { z } from 'zod';
import { cachedRead } from '@/cache/persistentCache';
import { catalogSchema, type CatalogEntry, type Cursor } from '@/domain/public';
import type { LanguageCode, ServiceItem, ServiceType } from '@/domain/types';
import { recordOperation } from '@/diagnostics/operations';
import { firebaseClients } from '@/services/firebase';
import { sanitizeQuery } from '@/utils/sanitizeQuery';
export const PAGE_SIZE = 20;
export function normalizeSearch(input: string) { return sanitizeQuery(input).normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim(); }
export const pageSchema = z.object({ items: z.array(catalogSchema).max(PAGE_SIZE), nextCursor: z.object({ value: z.string(), id: z.string() }).nullable() });
export interface CatalogFilter { locale: LanguageCode; categoryId?: string; subCategoryTag?: string; kind?: ServiceType | 'all'; search?: string }
export function getCatalogPage(uid: string, filter: CatalogFilter, cursor: Cursor | null = null, force = false) {
  const search = filter.search ? normalizeSearch(filter.search) : '';
  const key = 'publicCatalog:' + JSON.stringify([filter.locale, filter.categoryId ?? '', filter.subCategoryTag ?? '', filter.kind ?? 'all', search, cursor]);
  return cachedRead(uid, key, 15 * 60_000, pageSchema, async () => {
    const filters: QueryConstraint[] = [where('visibility', '==', 'published'), where('locale', '==', filter.locale)];
    if (filter.categoryId) filters.push(where('categoryId', '==', filter.categoryId));
    if (filter.subCategoryTag && filter.subCategoryTag !== 'all') filters.push(where('subCategoryTag', '==', filter.subCategoryTag));
    if (filter.kind && filter.kind !== 'all') filters.push(where('kind', '==', filter.kind));
    if (search) {
      if (Array.from(search).length < 2) throw new Error('Enter at least two characters.');
      filters.push(where('searchKeys', 'array-contains', search));
    }
    filters.push(orderBy('sortTitle'), orderBy(documentId()), limit(PAGE_SIZE));
    if (cursor) filters.push(startAfter(cursor.value, cursor.id));
    recordOperation('publicCatalog', { serverRequests: 1 });
    const result = await getDocsFromServer(query(collection(firebaseClients().db, 'publicCatalog'), ...filters));
    recordOperation('publicCatalog', { documentsRead: Math.max(1, result.size) });
    const items = result.docs.map((snapshot) => {
      const item = catalogSchema.parse(snapshot.data());
      if (snapshot.id !== item.catalogId || item.locale !== filter.locale) throw new Error('Published catalog identity is invalid.');
      return item;
    });
    const last = items.at(-1);
    return { items, nextCursor: items.length === PAGE_SIZE && last ? { value: last.sortTitle, id: last.catalogId } : null };
  }, force);
}
export function toServiceItem(entry: CatalogEntry): ServiceItem {
  return { id: entry.catalogId, locale: entry.locale, sourceVersion: entry.sourceVersion, categoryId: entry.categoryId,
    type: entry.kind, title: entry.title, agency: entry.agencyName, description: entry.summary,
    sourceDomain: entry.sourceDomain, sourceUrl: entry.sourceUrl || undefined,
    verifiedDate: entry.confidence === 'official_confirmed' && entry.lastVerified ? entry.lastVerified : undefined,
    subCategoryTag: entry.subCategoryTag || undefined };
}
