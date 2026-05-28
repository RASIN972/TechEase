import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { registerSuperProperties } from '@/services/analytics-service';

/** Free tier: max questions per local calendar day (resets at local midnight). */
export const FREE_DAILY_LIMIT = 2;

/** Pro tier: max questions per local calendar day (same counter resets at midnight). */
export const PRO_DAILY_LIMIT = 20;

function dailyLimit(isPro: boolean): number {
  return isPro ? PRO_DAILY_LIMIT : FREE_DAILY_LIMIT;
}

interface QuotaState {
  questionsUsedToday: number;
  lastQuestionDate: string | null;
  isPro: boolean;
  canAsk: () => boolean;
  hasHitLimit: () => boolean;
  /** Questions remaining today for the current tier (free or pro). */
  getRemainingToday: () => number;
  registerQuestion: () => void;
  setPro: (value: boolean) => void;
}

function todayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const useQuotaStore = create<QuotaState>()(
  persist(
    (set, get) => ({
      questionsUsedToday: 0,
      lastQuestionDate: null,
      isPro: false,

      canAsk: () => {
        const s = get();
        const today = todayKey();
        const limit = dailyLimit(s.isPro);
        if (s.lastQuestionDate !== today) return true;
        return s.questionsUsedToday < limit;
      },

      hasHitLimit: () => {
        const s = get();
        const today = todayKey();
        const limit = dailyLimit(s.isPro);
        if (s.lastQuestionDate !== today) return false;
        return s.questionsUsedToday >= limit;
      },

      getRemainingToday: () => {
        const s = get();
        const today = todayKey();
        const limit = dailyLimit(s.isPro);
        if (s.lastQuestionDate !== today) return limit;
        return Math.max(0, limit - s.questionsUsedToday);
      },

      registerQuestion: () => {
        const s = get();
        const today = todayKey();
        if (s.lastQuestionDate !== today) {
          set({ questionsUsedToday: 1, lastQuestionDate: today });
        } else {
          set({ questionsUsedToday: s.questionsUsedToday + 1 });
        }
      },

      setPro: (value) => {
        set({ isPro: value });
        registerSuperProperties({ is_pro: value });
      },
    }),
    {
      name: 'techease-quota',
      storage: createJSONStorage(() => AsyncStorage),
      /** Only persist data fields — never action names, so rehydration cannot clobber methods. */
      partialize: (state) => ({
        questionsUsedToday: state.questionsUsedToday,
        lastQuestionDate: state.lastQuestionDate,
        isPro: state.isPro,
      }),
      merge: (persisted, current) => {
        if (!persisted || typeof persisted !== 'object') return current;
        const p = persisted as Record<string, unknown>;
        return {
          ...current,
          questionsUsedToday:
            typeof p.questionsUsedToday === 'number'
              ? p.questionsUsedToday
              : current.questionsUsedToday,
          lastQuestionDate:
            p.lastQuestionDate === null || typeof p.lastQuestionDate === 'string'
              ? (p.lastQuestionDate as string | null)
              : current.lastQuestionDate,
          isPro: typeof p.isPro === 'boolean' ? p.isPro : current.isPro,
        };
      },
    },
  ),
);
