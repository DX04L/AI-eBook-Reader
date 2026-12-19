import { create } from 'zustand';
import type { ReadingPlan } from '@/services/readingPlan/engine';

// Local to this browser for now (guest pilot). Prefixed per the storage-key rule.
// Key keeps its original prefix on purpose: renaming it would orphan saved plans.
const STORAGE_KEY = 'aiebook.readingPlans.v1';

const load = (): ReadingPlan[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const save = (plans: ReadingPlan[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
  } catch {
    // Storage full or blocked: keep the in-memory state.
  }
};

interface ReadingPlanState {
  plans: ReadingPlan[];
  loaded: boolean;
  init: () => void;
  addPlan: (plan: ReadingPlan) => void;
  removePlan: (id: string) => void;
  setDayDone: (id: string, day: number, done: boolean) => void;
  updatePlan: (id: string, patch: Partial<ReadingPlan>) => void;
}

export const useReadingPlanStore = create<ReadingPlanState>((set, get) => {
  const commit = (plans: ReadingPlan[]) => {
    save(plans);
    set({ plans });
  };
  return {
    plans: [],
    loaded: false,
    init: () => {
      if (get().loaded) return;
      set({ plans: load(), loaded: true });
    },
    addPlan: (plan) => commit([...get().plans.filter((p) => p.id !== plan.id), plan]),
    removePlan: (id) => commit(get().plans.filter((p) => p.id !== id)),
    setDayDone: (id, day, done) =>
      commit(
        get().plans.map((p) => {
          if (p.id !== id) return p;
          const completed = { ...p.completed };
          if (done) completed[day] = new Date().toISOString();
          else delete completed[day];
          return { ...p, completed };
        }),
      ),
    updatePlan: (id, patch) =>
      commit(get().plans.map((p) => (p.id === id ? { ...p, ...patch } : p))),
  };
});
