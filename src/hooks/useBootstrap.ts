import { useQuery } from '@tanstack/react-query';
import { GUEST_SCOPE, invalidatePublicContent, PUBLIC_CACHE_SCOPE } from '@/cache/persistentCache';
import { queryClient } from '@/cache/queryClient';
import { getBootstrap } from '@/repositories/configRepository';
import { useAuth } from '@/services/auth/AuthProvider';

export { GUEST_SCOPE, PUBLIC_CACHE_SCOPE };

export function useBootstrap() {
  const { user, guest, setupError } = useAuth();
  const key = [PUBLIC_CACHE_SCOPE, 'bootstrap'] as const;
  const enabled = (!!user || guest) && !setupError;
  const result = useQuery({
    queryKey: key,
    queryFn: () => getBootstrap(PUBLIC_CACHE_SCOPE),
    enabled,
    staleTime: 24 * 60 * 60_000,
  });
  return {
    ...result,
    isPending: enabled && result.isPending,
    refresh: async () => {
      if (!enabled) return undefined;
      const previousVersion = result.data?.data.contentVersion;
      const data = await getBootstrap(PUBLIC_CACHE_SCOPE, true);
      if (previousVersion && data.data.contentVersion !== previousVersion) {
        await invalidatePublicContent(PUBLIC_CACHE_SCOPE);
        await queryClient.invalidateQueries({
          predicate: (query) =>
            query.queryKey[0] === PUBLIC_CACHE_SCOPE &&
            ['catalog', 'guide', 'related-guides', 'contacts', 'agencies'].includes(String(query.queryKey[1])),
        });
      }
      queryClient.setQueryData(key, data);
      return data;
    },
  };
}
