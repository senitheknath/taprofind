import { localize } from '@/domain/public';
import { usePreferencesStore } from '@/store/preferences';
import { useBootstrap } from './useBootstrap';
export function useLifeEvents() {
  const result = useBootstrap();
  const locale = usePreferencesStore((s) => s.selectedLanguage);
  return { ...result, resource: result.data, data: result.data?.data.lifeEvents.map((entry) => ({ id: entry.id, label: localize(entry.label, locale), query: localize(entry.query, locale) })) };
}
