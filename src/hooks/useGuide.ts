import { useQuery } from '@tanstack/react-query';
import { queryClient } from '@/cache/queryClient';
import { getGuide } from '@/repositories/guideRepository';
import { useAuth } from '@/services/auth/AuthProvider';
import { GUEST_SCOPE } from './useBootstrap';

export function useGuide(id: string) {
  const { user, setupError } = useAuth();
  const scope = user?.uid ?? GUEST_SCOPE;
  const key = [scope, 'guide', id];
  const enabled = !!user && !!id && !setupError;
  const result = useQuery({
    queryKey: key,
    queryFn: () => getGuide(scope, id),
    enabled,
    staleTime: 60 * 60_000,
  });
  return {
    ...result,
    isPending: enabled && result.isPending,
    refresh: async () => {
      const data = await getGuide(scope, id, true);
      queryClient.setQueryData(key, data);
      return data;
    },
  };
}
