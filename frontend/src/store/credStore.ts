import { create } from 'zustand';
import { api, parseErr, type Credential } from '../api/bindings';

interface State {
  items: Credential[];
  loading: boolean;
  error: string;
  lastBackupAtMs: number; // 0 = 从未备份
  refresh: () => Promise<void>;
  refreshLastBackup: () => Promise<void>;
  remove: (id: string) => Promise<void>;
  backup: (passphrase: string, keyword: string, destPath: string) => Promise<void>;
  restore: (passphrase: string, srcPath: string) => Promise<void>;
  exportPlain: (id: string, keyword: string, destPath: string) => Promise<void>;
}

export const useCredStore = create<State>((set, get) => ({
  items: [],
  loading: false,
  error: '',
  lastBackupAtMs: 0,
  async refresh() {
    set({ loading: true, error: '' });
    try {
      const items = await api.cred.list();
      set({ items: items ?? [], loading: false });
      await get().refreshLastBackup();
    } catch (e: any) {
      set({ error: parseErr(e).message, loading: false });
    }
  },
  async refreshLastBackup() {
    try {
      const ms = await api.cred.lastBackupAtMs();
      set({ lastBackupAtMs: ms ?? 0 });
    } catch {
      // 不阻断 refresh —— audit 查不到给 0 即可
    }
  },
  async remove(id) {
    await api.cred.delete(id);
    await get().refresh();
  },
  async backup(passphrase, keyword, destPath) {
    await api.cred.backupAge(passphrase, keyword, destPath);
    await get().refreshLastBackup();
  },
  async restore(passphrase, srcPath) {
    await api.cred.restoreAge(passphrase, srcPath);
    await get().refresh();
  },
  async exportPlain(id, keyword, destPath) {
    await api.cred.requestExport(id, keyword, destPath);
  },
}));
