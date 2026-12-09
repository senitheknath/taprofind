import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { LanguageCode } from '@/domain/types';
import type { ThemeMode } from '@/theme/tokens';

export interface PreferencesState {
  selectedLanguage: LanguageCode;
  themeMode: ThemeMode;
  textScaleIndex: number;
  hasCompletedOnboarding: boolean;
  hasHydrated: boolean;
  setSelectedLanguage: (language: LanguageCode) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setTextScaleIndex: (index: number) => void;
  completeOnboarding: () => void;
  setHasHydrated: (hydrated: boolean) => void;
}

/**
 * Non-sensitive UI preferences store persisted with AsyncStorage.
 * Tokens/secrets must NEVER be stored here.
 */
export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      selectedLanguage: 'en',
      themeMode: 'light',
      textScaleIndex: 0,
      hasCompletedOnboarding: false,
      hasHydrated: false,
      setSelectedLanguage: (selectedLanguage) => set({ selectedLanguage }),
      setThemeMode: (themeMode) => set({ themeMode }),
      setTextScaleIndex: (index) => set({ textScaleIndex: Math.max(0, Math.min(4, Math.round(index))) }),
      completeOnboarding: () => set({ hasCompletedOnboarding: true }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    }),
    {
      name: 'slic-ui-preferences-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        selectedLanguage: state.selectedLanguage,
        themeMode: state.themeMode,
        textScaleIndex: state.textScaleIndex,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
      }),
      onRehydrateStorage: (initial) => (state) => {
        (state ?? initial).setHasHydrated(true);
      },
    },
  ),
);
