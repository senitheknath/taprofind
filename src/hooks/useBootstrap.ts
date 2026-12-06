import { useQuery } from '@tanstack/react-query';
import { queryClient } from '@/cache/queryClient';
import { getBootstrap } from '@/repositories/configRepository';
import { useAuth } from '@/services/auth/AuthProvider';

export const GUEST_SCOPE = 'guest';

export function useBootstrap() {
  const { user, setupError } = useAuth();
  const scope = user?.uid ?? GUEST_SCOPE;
  const key = [scope, 'bootstrap'];
  const result = useQuery({
    queryKey: key,
    queryFn: () => getBootstrap(scope),
    enabled: !!user && !setupError,
    staleTime: 24 * 60 * 60_000,
  });
  return {
    ...result,
    refresh: async () => {
      const data = await getBootstrap(scope, true);
      queryClient.setQueryData(key, data);
      return data;
    },
  };
}
