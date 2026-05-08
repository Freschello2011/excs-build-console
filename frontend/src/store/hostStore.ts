import { create } from 'zustand';
import { api, type Host, type HostInput, type HealthCheck } from '../api/bindings';

interface State {
  items: Host[];
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  save: (in_: HostInput) => Promise<void>;
  remove: (name: string) => Promise<void>;
  healthCheck: (name: string) => Promise<HealthCheck>;
}

export const useHostStore = create<State>((set, get) => ({
  items: [],
  loading: false,
  error: '',
  async refresh() {
    set({ loading: true, error: '' });
    try {
      const items = await api.host.list();
      set({ items: items ?? [], loading: false });
    } catch (e: any) {
      set({ error: String(e?.message ?? e), loading: false });
    }
  },
  async save(in_) {
    await api.host.save(in_);
    await get().refresh();
  },
  async remove(name) {
    await api.host.delete(name);
    await get().refresh();
  },
  async healthCheck(name) {
    const hc = await api.host.healthCheck(name);
    await get().refresh();
    return hc;
  },
}));
