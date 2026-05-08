// 包 wailsjs 自动生成的 typed binding + 事件订阅。所有页面通过 `api.*`
// 调后端，通过 `events.on*` 订阅推流；不直接 import wailsjs 模块。
//
// 对应 Go 端：internal/interfaces/bindings.go + events.go
import * as B from '../../wailsjs/go/interfaces/Bindings';
import { EventsOn, EventsOff } from '../../wailsjs/runtime/runtime';
import type { dto, scanner, credential, interfaces } from '../../wailsjs/go/models';

export type Build = dto.Build;
export type BuildStep = dto.Step;
export type BuildHistoryPage = dto.BuildHistoryPage;
export type Credential = dto.Credential;
export type Host = dto.Host;
export type HostInput = dto.HostInput;
export type HealthCheck = dto.HealthCheck;
export type Snapshot = scanner.Snapshot;
export type Candidate = credential.Candidate;
export type ClaimItem = credential.ClaimItem;
export type HistoryFilter = interfaces.HistoryFilter;

export const api = {
  ping: () => B.Ping(),
  appVersion: () => B.AppVersion(),
  snapshot: () => B.SnapshotDashboard(),

  build: {
    runLocal: (target: string, version: string, releaseMode: boolean) =>
      B.BuildRunLocal(target, version, releaseMode),
    runRemote: (hostName: string, target: string, version: string) =>
      B.BuildRunRemote(hostName, target, version),
    cancel: (buildID: string) => B.BuildCancel(buildID),
    history: (filter: HistoryFilter) => B.BuildHistory(filter),
    findByID: (id: string) => B.BuildFindByID(id),
  },

  cred: {
    list: () => B.CredList(),
    scan: () => B.CredScan(),
    claim: (items: ClaimItem[]) => B.CredClaim(items),
    delete: (id: string) => B.CredDelete(id),
    backupAge: (passphrase: string, keyword: string, destPath: string) =>
      B.CredBackupAge(passphrase, keyword, destPath),
    restoreAge: (passphrase: string, srcPath: string) => B.CredRestoreAge(passphrase, srcPath),
    requestExport: (credID: string, keyword: string, destPath: string) =>
      B.CredRequestExport(credID, keyword, destPath),
    lastBackupAtMs: () => B.CredLastBackupAtMs(),
    exportIndex: () => B.CredExportIndex(),
  },

  host: {
    list: () => B.HostList(),
    save: (in_: HostInput) => B.HostSave(in_),
    delete: (name: string) => B.HostDelete(name),
    healthCheck: (name: string) => B.HostHealthCheck(name),
  },

  fs: {
    revealInFinder: (path: string) => B.FsRevealInFinder(path),
  },
};

// ---- Event payloads ----（与 Go 的 application/events.go 一一对应）

export interface BuildStartedEvent {
  buildId: string;
  target: string;
  version: string;
  hostName: string;
  startAtMs: number;
}

export interface BuildStepEvent {
  buildId: string;
  stepIdx: number;
  title: string;
  status: 'pending' | 'running' | 'done' | 'failed' | 'skipped';
  msg?: string;
}

export interface BuildLogEvent {
  buildId: string;
  stream: 'stdout' | 'stderr' | 'meta';
  level: 'info' | 'build' | 'ok' | 'warn' | 'error';
  text: string;
  tsMs: number;
}

export interface BuildDoneEvent {
  buildId: string;
  status: 'success' | 'failed' | 'cancelled' | 'pending' | 'running';
  artifactPath?: string;
  artifactSize?: number;
  durationMs: number;
  errorMsg?: string;
}

export interface HostHealthEvent {
  hostName: string;
  ready: boolean;
  detail?: string;
}

export interface CredClaimedEvent {
  credId: string;
  credType: string;
  source: string;
}

type Disposer = () => void;

function on<T>(name: string, cb: (p: T) => void): Disposer {
  EventsOn(name, cb as any);
  return () => EventsOff(name);
}

export const events = {
  onBuildStarted: (cb: (e: BuildStartedEvent) => void) => on('build:started', cb),
  onBuildStep:    (cb: (e: BuildStepEvent) => void)    => on('build:step', cb),
  onBuildLog:     (cb: (e: BuildLogEvent) => void)     => on('build:log', cb),
  onBuildDone:    (cb: (e: BuildDoneEvent) => void)    => on('build:done', cb),
  onHostHealth:   (cb: (e: HostHealthEvent) => void)   => on('host:health-changed', cb),
  onCredClaimed:  (cb: (e: CredClaimedEvent) => void)  => on('cred:claimed', cb),
};

// 工具：把后端 .Error() 字符串拆成 code + message + details
//   "CRED_MD5_MISMATCH: 中文 (extra)" → { code, message, details }
export function parseErr(err: unknown): { code: string; message: string; details: string } {
  const s = err instanceof Error ? err.message : String(err);
  const m = /^([A-Z_]+):\s*([^()]+?)(?:\s*\(([^)]+)\))?$/.exec(s);
  if (!m) return { code: '', message: s, details: '' };
  return { code: m[1], message: m[2].trim(), details: m[3] ?? '' };
}
