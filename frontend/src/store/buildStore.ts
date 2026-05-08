import { create } from 'zustand';
import {
  api,
  events,
  type Build,
  type BuildStartedEvent,
  type BuildStepEvent,
  type BuildLogEvent,
  type BuildDoneEvent,
} from '../api/bindings';

export interface RunningStep {
  idx: number;
  title: string;
  status: 'pending' | 'running' | 'done' | 'failed' | 'skipped';
  msg?: string;
  startedAtMs?: number;
  endedAtMs?: number;
}

export interface RunningBuild {
  id: string;
  target: string;
  version: string;
  hostName: string;
  startedAtMs: number;
  status: 'running' | 'success' | 'failed' | 'cancelled';
  steps: RunningStep[];
  artifactPath?: string;
  artifactSize?: number;
  durationMs?: number;
  errorMsg?: string;
}

interface State {
  current: RunningBuild | null;
  history: Build[];
  total: number;

  startWatching: () => () => void;

  triggerLocal: (target: string, version: string, releaseMode: boolean) => Promise<string>;
  triggerRemote: (hostName: string, target: string, version: string) => Promise<string>;
  cancel: (buildID: string) => Promise<void>;

  loadHistory: (limit?: number) => Promise<void>;
  clearCurrent: () => void;
}

export const useBuildStore = create<State>((set, get) => ({
  current: null,
  history: [],
  total: 0,

  startWatching() {
    const dStarted = events.onBuildStarted((e: BuildStartedEvent) => {
      set({
        current: {
          id: e.buildId,
          target: e.target,
          version: e.version,
          hostName: e.hostName,
          startedAtMs: e.startAtMs,
          status: 'running',
          steps: [],
        },
      });
    });

    const dStep = events.onBuildStep((e: BuildStepEvent) => {
      const cur = get().current;
      if (!cur || cur.id !== e.buildId) return;
      const next = [...cur.steps];
      const exists = next.findIndex((s) => s.idx === e.stepIdx);
      const updated: RunningStep = {
        idx: e.stepIdx,
        title: e.title,
        status: e.status,
        msg: e.msg,
        startedAtMs: exists >= 0 ? next[exists].startedAtMs : Date.now(),
        endedAtMs: e.status === 'done' || e.status === 'failed' || e.status === 'skipped' ? Date.now() : undefined,
      };
      if (exists >= 0) next[exists] = updated;
      else next.push(updated);
      set({ current: { ...cur, steps: next } });
    });

    const dDone = events.onBuildDone((e: BuildDoneEvent) => {
      const cur = get().current;
      if (!cur || cur.id !== e.buildId) return;
      set({
        current: {
          ...cur,
          status: e.status as RunningBuild['status'],
          artifactPath: e.artifactPath,
          artifactSize: e.artifactSize,
          durationMs: e.durationMs,
          errorMsg: e.errorMsg,
        },
      });
      // 顺手刷新历史
      void get().loadHistory();
    });

    return () => {
      dStarted();
      dStep();
      dDone();
    };
  },

  async triggerLocal(target, version, releaseMode) {
    const id = await api.build.runLocal(target, version, releaseMode);
    return id;
  },
  async triggerRemote(hostName, target, version) {
    return api.build.runRemote(hostName, target, version);
  },
  async cancel(buildID) {
    await api.build.cancel(buildID);
  },

  async loadHistory(limit = 50) {
    const page = await api.build.history({ limit });
    set({ history: page.items ?? [], total: page.total });
  },

  clearCurrent() {
    set({ current: null });
  },
}));

// 行级日志 store —— 与 RunningBuild 解耦，避免每行 setState 都触发重渲染。
// xterm 直接订阅 events.onBuildLog，不走 zustand。
