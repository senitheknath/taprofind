import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { queryClient } from '@/cache/queryClient';
import { invalidateDisk } from '@/cache/persistentCache';
import type { CatalogEntry, Cursor } from '@/domain/public';
import { getSavedMembership, getSavedPage, removeSavedGuide, saveGuide } from '@/repositories/savedRepository';
import { useAuth } from '@/services/auth/AuthProvider';
function refreshSavedQueries(uid: string, catalogId: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: [uid, 'saved'] }),
    queryClient.invalidateQueries({ queryKey: [uid, 'saved-membership', catalogId] }),
  ]);
}

export function useSavedMembership(catalogId?: string) {
  const { user } = useAuth();
  const uid = user?.uid ?? '';
  const id = catalogId ?? '';
  const key = [uid, 'saved-membership', id];
  const result = useQuery({
    queryKey: key,
    enabled: !!uid && !!id,
    queryFn: () => getSavedMembership(uid, id),
  });
  return {
    status: result.isError ? 'unknown' : result.data?.data === true ? 'saved'
      : result.data?.data === false && !result.data.offline ? 'unsaved' : 'unknown',
    error: result.error,
    refresh: async () => {
      await invalidateDisk(uid, 'saved:membership:' + id);
      return result.refetch();
    },
  } as const;
}

export function useSaved() {
  const { user } = useAuth();
  const uid = user?.uid ?? '';
  const result = useInfiniteQuery({ queryKey: [uid, 'saved'], enabled: !!uid, initialPageParam: null as Cursor | null,
    queryFn: ({ pageParam }) => getSavedPage(uid, pageParam), getNextPageParam: (page) => page.data.nextCursor ?? undefined });
  const remove = useMutation({ mutationFn: (id: string) => removeSavedGuide(uid, id),
    onSuccess: (_, id) => refreshSavedQueries(uid, id) });
  return { ...result, remove, items: result.data?.pages.flatMap((page) => page.data.items) ?? [],
    offline: result.data?.pages.some((page) => page.offline) ?? false,
    refresh: async () => { await invalidateDisk(uid, 'saved:'); return result.refetch(); } };
}
export function useSaveGuide() {
  const { user } = useAuth();
  return useMutation({ mutationFn: async (entry: CatalogEntry) => {
    if (!user) throw new Error('Sign in to save a guide.');
    await saveGuide(user.uid, entry);
    return user.uid;
  }, onSuccess: (uid, entry) => refreshSavedQueries(uid, entry.catalogId) });
}
export function useRemoveSavedGuide() {
  const { user } = useAuth();
  return useMutation({ mutationFn: async (catalogId: string) => {
    if (!user) throw new Error('Sign in to manage saved guides.');
    await removeSavedGuide(user.uid, catalogId);
    return user.uid;
  }, onSuccess: (uid, catalogId) => refreshSavedQueries(uid, catalogId) });
}
