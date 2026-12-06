import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { LanguageCode } from '@/domain/types';

export interface PreferencesState {
  selectedLanguage: LanguageCode;
  hasCompletedOnboarding: boolean;
  hasHydrated: boolean;
  setSelectedLanguage: (language: LanguageCode) => void;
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
      hasCompletedOnboarding: false,
      hasHydrated: false,
      setSelectedLanguage: (selectedLanguage) => set({ selectedLanguage }),
      completeOnboarding: () => set({ hasCompletedOnboarding: true }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    }),
    {
      name: 'slic-ui-preferences-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        selectedLanguage: state.selectedLanguage,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
      }),
      onRehydrateStorage: (initial) => (state) => {
        (state ?? initial).setHasHydrated(true);
      },
    },
  ),
);
