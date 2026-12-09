import { useQuery } from '@tanstack/react-query';
import { PUBLIC_CACHE_SCOPE } from '@/cache/persistentCache';
import { queryClient } from '@/cache/queryClient';
import { getGuide } from '@/repositories/guideRepository';
import { useAuth } from '@/services/auth/AuthProvider';

export function useGuide(id: string) {
  const { user, guest, setupError } = useAuth();
  const key = [PUBLIC_CACHE_SCOPE, 'guide', id] as const;
  const enabled = (!!user || guest) && !!id && !setupError;
  const result = useQuery({
    queryKey: key,
    queryFn: () => getGuide(PUBLIC_CACHE_SCOPE, id),
    enabled,
    staleTime: 60 * 60_000,
  });
  return {
    ...result,
    isPending: enabled && result.isPending,
    refresh: async () => {
      if (!enabled) return undefined;
      const data = await getGuide(PUBLIC_CACHE_SCOPE, id, true);
      queryClient.setQueryData(key, data);
      return data;
    },
  };
}
