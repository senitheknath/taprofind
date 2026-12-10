import { useCallback, useMemo } from 'react';
import { Platform } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  readNewsBookmarks,
  removeNewsBookmark,
  toggleNewsBookmark,
} from '@/cache/newsBookmarks';
import type { NewsArticle } from '@/domain/news';

export const NEWS_BOOKMARKS_QUERY_KEY = ['news', 'bookmarks'] as const;

/**
 * Local device bookmark hook for News.lk articles (zero Firebase/auth required).
 * Synchronized across Home, Government News, and Saved News screens via TanStack Query.
 */
export function useNewsBookmarks() {
  const queryClient = useQueryClient();
  const enabled = Platform.OS !== 'web';

  const query = useQuery<NewsArticle[]>({
    queryKey: NEWS_BOOKMARKS_QUERY_KEY,
    queryFn: readNewsBookmarks,
    enabled,
    staleTime: Infinity,
  });

  const bookmarkedIds = useMemo(
    () => new Set((query.data ?? []).map((item) => item.id)),
    [query.data],
  );

  const toggleMutation = useMutation({
    mutationFn: (article: NewsArticle) => toggleNewsBookmark(article),
    onMutate: async (article) => {
      await queryClient.cancelQueries({ queryKey: NEWS_BOOKMARKS_QUERY_KEY });
      const previous = queryClient.getQueryData<NewsArticle[]>(NEWS_BOOKMARKS_QUERY_KEY) ?? [];
      const exists = previous.some((item) => item.id === article.id);
      const optimistic = exists
        ? previous.filter((item) => item.id !== article.id)
        : [article, ...previous];
      queryClient.setQueryData(NEWS_BOOKMARKS_QUERY_KEY, optimistic);
      return { previous };
    },
    onSuccess: (result) => {
      queryClient.setQueryData(NEWS_BOOKMARKS_QUERY_KEY, result.items);
    },
    onError: (_error, _article, context) => {
      if (context?.previous) {
        queryClient.setQueryData(NEWS_BOOKMARKS_QUERY_KEY, context.previous);
      }
    },
  });

  const removeMutation = useMutation({
    mutationFn: (articleId: string) => removeNewsBookmark(articleId),
    onMutate: async (articleId) => {
      await queryClient.cancelQueries({ queryKey: NEWS_BOOKMARKS_QUERY_KEY });
      const previous = queryClient.getQueryData<NewsArticle[]>(NEWS_BOOKMARKS_QUERY_KEY) ?? [];
      queryClient.setQueryData(
        NEWS_BOOKMARKS_QUERY_KEY,
        previous.filter((item) => item.id !== articleId),
      );
      return { previous };
    },
    onSuccess: (items) => {
      queryClient.setQueryData(NEWS_BOOKMARKS_QUERY_KEY, items);
    },
    onError: (_error, _articleId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(NEWS_BOOKMARKS_QUERY_KEY, context.previous);
      }
    },
  });

  const isBookmarked = useCallback((id: string) => bookmarkedIds.has(id), [bookmarkedIds]);

  const toggle = useCallback(
    (article: NewsArticle) => {
      if (!enabled) return;
      toggleMutation.mutate(article);
    },
    [enabled, toggleMutation],
  );

  const remove = useCallback(
    (articleId: string) => {
      if (!enabled) return;
      removeMutation.mutate(articleId);
    },
    [enabled, removeMutation],
  );

  return {
    items: query.data ?? [],
    count: query.data?.length ?? 0,
    isPending: enabled && query.isPending,
    isBookmarked,
    toggle,
    remove,
    error: toggleMutation.error ?? removeMutation.error ?? query.error,
  };
}
