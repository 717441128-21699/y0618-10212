import { create } from 'zustand';
import type { AnalysisTask } from '../../shared/types.js';
import { api } from '../lib/api.js';

interface AppState {
  tasks: (AnalysisTask & { variantCount: number })[];
  loading: boolean;
  error: string | null;
  loadTasks: () => Promise<void>;
  getTask: (id: string) => (AnalysisTask & { variantCount: number }) | undefined;
}

export const useStore = create<AppState>((set, get) => ({
  tasks: [],
  loading: false,
  error: null,

  async loadTasks() {
    set({ loading: true, error: null });
    try {
      const data = await api.listTasks();
      set({ tasks: data, loading: false });
    } catch (err: any) {
      set({ error: err.message, loading: false });
    }
  },

  getTask(id: string) {
    return get().tasks.find(t => t.id === id);
  }
}));
