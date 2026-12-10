import { localize } from '@/domain/public';
import { usePreferencesStore } from '@/store/preferences';
import { useBootstrap } from './useBootstrap';
export function useEmergencyNumbers() {
  const result = useBootstrap();
  const locale = usePreferencesStore((s) => s.selectedLanguage);
  return { ...result, resource: result.data, data: result.data?.data.emergencyNumbers.map((entry) => ({ ...entry, label: localize(entry.label, locale) })) };
}
