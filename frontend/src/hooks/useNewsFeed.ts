import { useCallback, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { isNewsCacheStale, readNewsCache } from '@/cache/newsCache';
import { queryClient } from '@/cache/queryClient';
import { NEWS_CONFIG, type NewsFeedResult, type NewsLanguage } from '@/domain/news';
import { getNewsFeed } from '@/repositories/newsRepository';
import { usePreferencesStore } from '@/store/preferences';

export const newsFeedQueryKey = (language: NewsLanguage) => ['news', 'feed', language] as const;

/**
 * Shared News.lk feed hook for Home preview and full Government News screen.
 * Disabled on Web (`Platform.OS === 'web'`) per platform policy.
 */
export function useNewsFeed(languageOverride?: NewsLanguage) {
  const selectedLanguage = usePreferencesStore((s) => s.selectedLanguage);
  const language: NewsLanguage = languageOverride ?? selectedLanguage;
  const enabled = true;
  const key = newsFeedQueryKey(language);

  const query = useQuery<NewsFeedResult>({
    queryKey: key,
    queryFn: ({ signal }) => getNewsFeed(language, { signal }),
    enabled,
    staleTime: NEWS_CONFIG.cacheTTL,
    gcTime: NEWS_CONFIG.cacheTTL * 2,
  });

  // Hydrate cached articles immediately while a stale refresh runs in the background.
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    if (!queryClient.getQueryData(key)) {
      void readNewsCache(language).then((cached) => {
        if (!active || !cached || queryClient.getQueryData(key)) return;
        queryClient.setQueryData<NewsFeedResult>(key, {
          articles: cached.articles,
          language,
          lastFetchedAt: cached.lastFetchedAt,
          offline: false,
          fromCache: true,
          sourceStatus: 'ok',
          stale: isNewsCacheStale(cached),
        });
      });
    }
    return () => {
      active = false;
    };
  }, [enabled, key, language]);

  // Refresh only when returning to foreground AND cached data is stale (never polls).
  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return;
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      const current = queryClient.getQueryData<NewsFeedResult>(key);
      const expired =
        !current?.lastFetchedAt || Date.now() - current.lastFetchedAt >= NEWS_CONFIG.cacheTTL;
      if (expired) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [enabled, key]);

  const refresh = useCallback(async () => {
    if (!enabled) return undefined;
    const fresh = await getNewsFeed(language, { force: true });
    queryClient.setQueryData(key, fresh);
    return fresh;
  }, [enabled, key, language]);

  return {
    ...query,
    enabled,
    language,
    articles: query.data?.articles ?? [],
    lastFetchedAt: query.data?.lastFetchedAt ?? null,
    offline: query.data?.offline ?? false,
    sourceStatus: query.data?.sourceStatus ?? 'ok',
    isPending: enabled && query.isPending && !query.data,
    refresh,
  };
}
