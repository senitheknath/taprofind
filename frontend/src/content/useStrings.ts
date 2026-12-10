import { usePreferencesStore } from '@/store/preferences';
import { strings, type AppStrings } from './strings';
import { si, ta } from './locales';
export function useStrings(): AppStrings {
  const language = usePreferencesStore((s) => s.selectedLanguage);
  return language === 'si' ? si : language === 'ta' ? ta : strings;
}
