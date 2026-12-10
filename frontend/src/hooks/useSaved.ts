import { useMemo } from 'react';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { invalidateDisk } from '@/cache/persistentCache';
import type { CatalogEntry, Cursor, Page, Resource } from '@/domain/public';
import { getVerifiedDate } from '@/domain/verification';
import { syncLegacySavedCount } from '@/repositories/profileRepository';
import {
  getSavedMembership,
  getSavedMembershipBatch,
  getSavedPage,
  removeSavedGuide,
  saveGuide,
  type SavedRow,
} from '@/repositories/savedRepository';
import { useAuth } from '@/services/auth/AuthProvider';
import { useProfileQuery } from './useProfileSync';

type SavedInfinite = InfiniteData<Resource<Page<SavedRow>>>;
type ProfileData = { preferredLanguage: 'en' | 'si' | 'ta'; savedCount?: number; createdAt: unknown; updatedAt: unknown };

interface OptimisticSnapshot {
  uid: string;
  catalogId: string;
  previousSaved: SavedInfinite | undefined;
  previousMembership: Resource<boolean> | undefined;
  previousBatches: [QueryKey, Resource<string[]> | undefined][];
  previousProfile: ProfileData | undefined;
}

function refreshSavedQueries(client: QueryClient, uid: string, catalogId: string, savedCount?: number) {
  if (typeof savedCount === 'number') {
    client.setQueryData<ProfileData>([uid, 'profile'], (prev) =>
      prev ? { ...prev, savedCount } : prev,
    );
  }
  return Promise.all([
    client.invalidateQueries({ queryKey: [uid, 'saved'] }),
    client.invalidateQueries({ queryKey: [uid, 'saved-membership', catalogId] }),
    client.invalidateQueries({ queryKey: [uid, 'saved-batch'] }),
  ]);
}

function restoreOptimisticSnapshot(client: QueryClient, snapshot?: OptimisticSnapshot) {
  if (!snapshot) return;
  const { uid, catalogId, previousSaved, previousMembership, previousBatches, previousProfile } = snapshot;
  client.setQueryData([uid, 'saved'], previousSaved);
  client.setQueryData([uid, 'saved-membership', catalogId], previousMembership);
  for (const [key, data] of previousBatches) {
    client.setQueryData(key, data);
  }
  client.setQueryData([uid, 'profile'], previousProfile);
}

export function useSavedMembership(catalogId?: string) {
  const { user } = useAuth();
  const uid = user?.uid ?? '';
  const id = catalogId ?? '';
  const key = [uid, 'saved-membership', id] as const;
  const enabled = !!uid && !!id;
  const result = useQuery({
    queryKey: key,
    enabled,
    queryFn: () => getSavedMembership(uid, id),
  });
  return {
    status: result.isError
      ? 'unknown'
      : result.data?.data === true
        ? 'saved'
        : result.data?.data === false && !result.data.offline
          ? 'unsaved'
          : 'unknown',
    error: result.error,
    refresh: async () => {
      if (!enabled) return undefined;
      await invalidateDisk(uid, 'saved:membership:' + id);
      return result.refetch();
    },
  } as const;
}

/**
 * Resolves bookmark state accurately for a specific list of visible catalog IDs
 * without downloading the entire saved collection.
 */
export function useSavedIdsForCatalog(catalogIds: readonly string[]) {
  const { user } = useAuth();
  const uid = user?.uid ?? '';
  const sortedIds = useMemo(
    () => Array.from(new Set(catalogIds.filter(Boolean))).sort(),
    [catalogIds],
  );
  const enabled = !!uid && sortedIds.length > 0;
  const result = useQuery({
    queryKey: [uid, 'saved-batch', sortedIds] as const,
    enabled,
    queryFn: () => getSavedMembershipBatch(uid, sortedIds),
  });

  const savedIds = useMemo(() => new Set(result.data?.data ?? []), [result.data?.data]);
  return {
    ...result,
    savedIds,
    refresh: async () => {
      if (!enabled) return undefined;
      await invalidateDisk(uid, 'saved:batch:');
      return result.refetch();
    },
  };
}

/**
 * Returns the accurate total saved count for the signed-in citizen with 0 extra reads once
 * `profile.savedCount` is populated (and performs a single bounded backfill for legacy profiles).
 */
export function useSavedCount() {
  const { user } = useAuth();
  const uid = user?.uid ?? '';
  const client = useQueryClient();
  const profile = useProfileQuery();
  const needsBackfill = !!uid && !!profile.data && profile.data.savedCount === undefined;

  const backfill = useQuery({
    queryKey: [uid, 'saved-count-backfill'] as const,
    enabled: needsBackfill,
    staleTime: Infinity,
    queryFn: async () => {
      const total = await syncLegacySavedCount(uid);
      client.setQueryData<ProfileData>([uid, 'profile'], (prev) =>
        prev ? { ...prev, savedCount: total } : prev,
      );
      return total;
    },
  });

  const count = profile.data?.savedCount ?? backfill.data ?? 0;
  const ready =
    !uid ||
    profile.data?.savedCount !== undefined ||
    backfill.isSuccess;

  return {
    count,
    ready,
    isPending: !!uid && (profile.isPending || (needsBackfill && backfill.isPending)),
    error: profile.error ?? backfill.error,
  };
}

export function useSaveGuide() {
  const { user } = useAuth();
  const client = useQueryClient();

  return useMutation({
    mutationFn: async (entry: CatalogEntry) => {
      if (!user) {
        throw Object.assign(new Error('Sign in to save a guide.'), { code: 'app/auth-required' });
      }
      const result = await saveGuide(user.uid, entry);
      return { uid: user.uid, ...result };
    },
    onMutate: async (entry): Promise<OptimisticSnapshot | undefined> => {
      if (!user) return undefined;
      const uid = user.uid;
      const catalogId = entry.catalogId;
      await Promise.all([
        client.cancelQueries({ queryKey: [uid, 'saved'] }),
        client.cancelQueries({ queryKey: [uid, 'saved-membership', catalogId] }),
        client.cancelQueries({ queryKey: [uid, 'saved-batch'] }),
        client.cancelQueries({ queryKey: [uid, 'profile'] }),
      ]);

      const previousSaved = client.getQueryData<SavedInfinite>([uid, 'saved']);
      const previousMembership = client.getQueryData<Resource<boolean>>([uid, 'saved-membership', catalogId]);
      const previousBatches = client.getQueriesData<Resource<string[]>>({ queryKey: [uid, 'saved-batch'] });
      const previousProfile = client.getQueryData<ProfileData>([uid, 'profile']);

      const wasSaved =
        previousMembership?.data === true ||
        previousBatches.some(([, data]) => data?.data.includes(catalogId)) ||
        (previousSaved?.pages.some((p) => p.data.items.some((item) => item.catalogId === catalogId)) ?? false);

      const now = Date.now();
      client.setQueryData<Resource<boolean>>([uid, 'saved-membership', catalogId], {
        data: true,
        offline: false,
        syncedAt: now,
      });

      for (const [key, data] of previousBatches) {
        const keyIds = Array.isArray(key[2]) ? (key[2] as string[]) : [];
        if (data && keyIds.includes(catalogId) && !data.data.includes(catalogId)) {
          client.setQueryData<Resource<string[]>>(key, {
            ...data,
            data: [...data.data, catalogId].sort(),
          });
        }
      }

      if (!wasSaved) {
        const optimisticRow: SavedRow = {
          catalogId: entry.catalogId,
          locale: entry.locale,
          sourceVersion: entry.sourceVersion,
          kind: entry.kind,
          categoryId: entry.categoryId,
          title: entry.title,
          summary: entry.summary,
          agencyName: entry.agencyName,
          sourceDomain: entry.sourceDomain,
          sourceUrl: entry.sourceUrl,
          lastVerified: getVerifiedDate(entry.confidence, entry.lastVerified) ?? '',
          savedAt: now,
        };
        if (previousSaved && previousSaved.pages.length > 0) {
          client.setQueryData<SavedInfinite>([uid, 'saved'], {
            ...previousSaved,
            pages: previousSaved.pages.map((page, index) =>
              index === 0
                ? {
                    ...page,
                    data: {
                      ...page.data,
                      items: [
                        optimisticRow,
                        ...page.data.items.filter((item) => item.catalogId !== catalogId),
                      ],
                    },
                  }
                : page,
            ),
          });
        }
        if (previousProfile && typeof previousProfile.savedCount === 'number') {
          client.setQueryData<ProfileData>([uid, 'profile'], {
            ...previousProfile,
            savedCount: previousProfile.savedCount + 1,
          });
        }
      }

      return { uid, catalogId, previousSaved, previousMembership, previousBatches, previousProfile };
    },
    onError: (_error, _entry, context) => {
      restoreOptimisticSnapshot(client, context);
    },
    onSuccess: ({ uid, savedCount }, entry) =>
      refreshSavedQueries(client, uid, entry.catalogId, savedCount),
  });
}

export function useRemoveSavedGuide() {
  const { user } = useAuth();
  const client = useQueryClient();

  return useMutation({
    mutationFn: async (catalogId: string) => {
      if (!user) {
        throw Object.assign(new Error('Sign in to manage saved guides.'), { code: 'app/auth-required' });
      }
      const result = await removeSavedGuide(user.uid, catalogId);
      return { uid: user.uid, ...result };
    },
    onMutate: async (catalogId): Promise<OptimisticSnapshot | undefined> => {
      if (!user) return undefined;
      const uid = user.uid;
      await Promise.all([
        client.cancelQueries({ queryKey: [uid, 'saved'] }),
        client.cancelQueries({ queryKey: [uid, 'saved-membership', catalogId] }),
        client.cancelQueries({ queryKey: [uid, 'saved-batch'] }),
        client.cancelQueries({ queryKey: [uid, 'profile'] }),
      ]);

      const previousSaved = client.getQueryData<SavedInfinite>([uid, 'saved']);
      const previousMembership = client.getQueryData<Resource<boolean>>([uid, 'saved-membership', catalogId]);
      const previousBatches = client.getQueriesData<Resource<string[]>>({ queryKey: [uid, 'saved-batch'] });
      const previousProfile = client.getQueryData<ProfileData>([uid, 'profile']);

      const wasSaved =
        previousMembership?.data !== false &&
        (previousMembership?.data === true ||
          previousBatches.some(([, data]) => data?.data.includes(catalogId)) ||
          (previousSaved?.pages.some((p) => p.data.items.some((item) => item.catalogId === catalogId)) ?? false));

      client.setQueryData<Resource<boolean>>([uid, 'saved-membership', catalogId], {
        data: false,
        offline: false,
        syncedAt: Date.now(),
      });

      for (const [key, data] of previousBatches) {
        if (data && data.data.includes(catalogId)) {
          client.setQueryData<Resource<string[]>>(key, {
            ...data,
            data: data.data.filter((id) => id !== catalogId),
          });
        }
      }

      if (previousSaved) {
        client.setQueryData<SavedInfinite>([uid, 'saved'], {
          ...previousSaved,
          pages: previousSaved.pages.map((page) => ({
            ...page,
            data: {
              ...page.data,
              items: page.data.items.filter((item) => item.catalogId !== catalogId),
            },
          })),
        });
      }

      if (wasSaved && previousProfile && typeof previousProfile.savedCount === 'number') {
        client.setQueryData<ProfileData>([uid, 'profile'], {
          ...previousProfile,
          savedCount: Math.max(0, previousProfile.savedCount - 1),
        });
      }

      return { uid, catalogId, previousSaved, previousMembership, previousBatches, previousProfile };
    },
    onError: (_error, _catalogId, context) => {
      restoreOptimisticSnapshot(client, context);
    },
    onSuccess: ({ uid, savedCount }, catalogId) =>
      refreshSavedQueries(client, uid, catalogId, savedCount),
  });
}

export function useSaved() {
  const { user } = useAuth();
  const uid = user?.uid ?? '';
  const enabled = !!uid;
  const result = useInfiniteQuery({
    queryKey: [uid, 'saved'] as const,
    enabled,
    initialPageParam: null as Cursor | null,
    queryFn: ({ pageParam }) => getSavedPage(uid, pageParam),
    getNextPageParam: (page) => page.data.nextCursor ?? undefined,
  });
  const remove = useRemoveSavedGuide();

  const items = useMemo(() => {
    const seen = new Set<string>();
    const deduped: SavedRow[] = [];
    for (const page of result.data?.pages ?? []) {
      for (const item of page.data.items) {
        if (!seen.has(item.catalogId)) {
          seen.add(item.catalogId);
          deduped.push(item);
        }
      }
    }
    return deduped;
  }, [result.data?.pages]);

  return {
    ...result,
    isPending: enabled && result.isPending,
    remove,
    items,
    offline: result.data?.pages.some((page) => page.offline) ?? false,
    refresh: async () => {
      if (!enabled) return undefined;
      await invalidateDisk(uid, 'saved:');
      return result.refetch();
    },
  };
}
