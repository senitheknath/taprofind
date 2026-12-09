import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryClient } from '@/cache/queryClient';
import { getOrCreateProfile, changeProfileLanguage } from '@/repositories/profileRepository';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { useProfileSyncState } from '@/store/profileSync';
export function useProfileQuery() {
  const { user } = useAuth();
  const language = usePreferencesStore((state) => state.selectedLanguage);
  return useQuery({
    queryKey: [user?.uid, 'profile'],
    enabled: !!user,
    queryFn: () => getOrCreateProfile(user!.uid, language),
    staleTime: 24 * 60 * 60_000,
  });
}

export function useProfileSync() {
  const { user } = useAuth();
  const language = usePreferencesStore((state) => state.selectedLanguage);
  const setLanguage = usePreferencesStore((state) => state.setSelectedLanguage);
  const hydratedUid = useRef<string | null>(null);
  const failedLanguage = useRef<string | null>(null);
  const retry = useProfileSyncState((state) => state.retry);
  const setStatus = useProfileSyncState((state) => state.setStatus);
  const previousRetry = useRef(retry);
  const profile = useProfileQuery();
  useEffect(() => {
    if (!user) { hydratedUid.current = null; failedLanguage.current = null; setStatus(false); return; }
    if (!profile.data) return;
    if (retry !== previousRetry.current) { previousRetry.current = retry; failedLanguage.current = null; }
    if (hydratedUid.current !== user.uid) {
      hydratedUid.current = user.uid;
      setLanguage(profile.data.preferredLanguage);
      return;
    }
    const failureKey = user.uid + ':' + language;
    if (language === profile.data.preferredLanguage || failedLanguage.current === failureKey) return;
    const timeout = setTimeout(() => {
      setStatus(true);
      void changeProfileLanguage(user.uid, language).then(() => {
        failedLanguage.current = null;
        setStatus(false);
        queryClient.setQueryData([user.uid, 'profile'], { ...profile.data, preferredLanguage: language });
      }).catch((error: unknown) => { failedLanguage.current = failureKey; setStatus(false, error); });
    }, 500);
    return () => clearTimeout(timeout);
  }, [user, language, profile.data, setLanguage, retry, setStatus]);
  return profile;
}
