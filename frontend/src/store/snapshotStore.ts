import { create } from 'zustand';
import { api, type Snapshot } from '../api/bindings';

interface State {
  snapshot: Snapshot | null;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
}

export const useSnapshotStore = create<State>((set) => ({
  snapshot: null,
  loading: false,
  error: '',
  async refresh() {
    set({ loading: true, error: '' });
    try {
      const snap = await api.snapshot();
      set({ snapshot: snap, loading: false });
    } catch (e: any) {
      set({ error: String(e?.message ?? e), loading: false });
    }
  },
}));
