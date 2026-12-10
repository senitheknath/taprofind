import { QueryClient } from '@tanstack/react-query';
export function isTransient(error: unknown): boolean {
  const code = (error as { code?: string })?.code ?? '';
  return /unavailable|deadline-exceeded|network-request-failed|aborted/.test(code);
}
export const queryClient = new QueryClient({ defaultOptions: {
  queries: {
    networkMode: 'always',
    staleTime: 15 * 60_000, gcTime: 60 * 60_000,
    refetchOnWindowFocus: false, refetchOnReconnect: false,
    retry: (attempt, error) => attempt < 2 && isTransient(error),
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
  },
  mutations: { retry: false },
} });
