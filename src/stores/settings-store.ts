import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface SettingsState {
  hasCompletedOnboarding: boolean;
  setOnboardingComplete: () => void;
  pendingSuggestion: string | null;
  setPendingSuggestion: (q: string | null) => void;
  dailyTipsEnabled: boolean;
  setDailyTipsEnabled: (enabled: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      hasCompletedOnboarding: false,
      pendingSuggestion: null,
      dailyTipsEnabled: false,
      setOnboardingComplete: () => set({ hasCompletedOnboarding: true }),
      setPendingSuggestion: (q) => set({ pendingSuggestion: q }),
      setDailyTipsEnabled: (enabled) => set({ dailyTipsEnabled: enabled }),
    }),
    {
      name: 'techease-settings',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        pendingSuggestion: state.pendingSuggestion,
        dailyTipsEnabled: state.dailyTipsEnabled,
      }),
    },
  ),
);
