import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { GUEST_SCOPE } from '@/cache/persistentCache';
import { queryClient } from '@/cache/queryClient';
import { readRecentGuides, rememberGuide, type RecentGuide } from '@/cache/recentGuides';
import type { LanguageCode } from '@/domain/types';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';

export type RememberGuideInput = Omit<RecentGuide, 'viewedAt' | 'locale'> & {
  locale?: LanguageCode;
};

export function useRecentGuides() {
  const { user } = useAuth();
  const locale = usePreferencesStore((s) => s.selectedLanguage);
  const scope = user?.uid ?? GUEST_SCOPE;
  return useQuery({
    queryKey: [scope, 'recent-guides', locale],
    queryFn: () => readRecentGuides(scope, locale),
  });
}

export function useRememberGuide() {
  const { user } = useAuth();
  const selectedLanguage = usePreferencesStore((s) => s.selectedLanguage);
  const scope = user?.uid ?? GUEST_SCOPE;

  return useCallback(
    (guide: RememberGuideInput) => {
      const targetLocale = guide.locale ?? selectedLanguage;
      void rememberGuide(scope, { ...guide, locale: targetLocale })
        .then(() =>
          queryClient.invalidateQueries({ queryKey: [scope, 'recent-guides', targetLocale] }),
        )
        .catch(() => undefined);
    },
    [scope, selectedLanguage],
  );
}
