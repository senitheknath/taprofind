import { beforeEach, describe, expect, it } from 'vitest';
import { readNewsBookmarks, toggleNewsBookmark } from '@/cache/newsBookmarks';
import { readRecentGuides, rememberGuide } from '@/cache/recentGuides';
import { clearRecentSearches, readRecentSearches, rememberSearch } from '@/cache/recentSearches';
import { webStorage } from '@/cache/storage';

describe('Web local storage & caches', () => {
  beforeEach(async () => {
    const keys = await webStorage.getAllKeys();
    await webStorage.multiRemove(keys);
  });

  it('persists and clears key-value pairs via webStorage', async () => {
    await webStorage.setItem('taprofind:test', 'hello');
    expect(await webStorage.getItem('taprofind:test')).toBe('hello');
    expect(await webStorage.getAllKeys()).toContain('taprofind:test');
    await webStorage.removeItem('taprofind:test');
    expect(await webStorage.getItem('taprofind:test')).toBeNull();
  });

  it('stores, deduplicates, and clears recent searches', async () => {
    await rememberSearch('guest', 'Passport');
    await rememberSearch('guest', 'NIC');
    await rememberSearch('guest', 'passport');
    const items = await readRecentSearches('guest');
    expect(items).toEqual(['passport', 'NIC']);

    await clearRecentSearches('guest');
    expect(await readRecentSearches('guest')).toEqual([]);
  });

  it('tracks recently viewed guides per locale', async () => {
    await rememberGuide('guest', {
      catalogId: 'passport_en',
      categoryId: 'identity',
      locale: 'en',
      title: 'Apply for a Passport',
      agencyName: 'Department of Immigration',
    });
    const recent = await readRecentGuides('guest', 'en');
    expect(recent).toHaveLength(1);
    expect(recent[0]?.catalogId).toBe('passport_en');
  });

  it('toggles news bookmarks locally', async () => {
    const article = {
      id: 'news-1',
      title: 'Digital ID rollout',
      description: 'Details released.',
      articleUrl: 'https://www.news.lk/news/item/1',
      imageUrl: null,
      category: 'Current Affairs',
      categoryKey: 'current_affairs' as const,
      publishedAt: '2026-12-10T06:00:00.000Z',
      language: 'en' as const,
      source: 'News.lk' as const,
    };

    const added = await toggleNewsBookmark(article);
    expect(added.saved).toBe(true);
    expect(await readNewsBookmarks()).toHaveLength(1);

    const removed = await toggleNewsBookmark(article);
    expect(removed.saved).toBe(false);
    expect(await readNewsBookmarks()).toHaveLength(0);
  });
});
