import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { QuestionAnswer } from '@/types/question';

interface HistoryState {
  items: QuestionAnswer[];
  append: (item: QuestionAnswer) => void;
  remove: (id: string) => void;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set) => ({
      items: [],
      append: (item) =>
        set((s) => ({ items: [item, ...s.items] })),
      remove: (id) =>
        set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      clear: () => set({ items: [] }),
    }),
    {
      name: 'techease-history',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
