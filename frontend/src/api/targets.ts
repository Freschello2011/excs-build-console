// Target 元数据：图标 + 中文名 + 分组 + 是否远程 only / 是否支持 release。
// 与 Go 端 internal/domain/target.go 的 Target / 路由判定函数对应。

export type TargetID =
  | 'control-macos'
  | 'control-android'
  | 'control-ios'
  | 'control-win-x64'
  | 'exhibit-osx-arm64'
  | 'exhibit-win-x64'
  | 'exhibit-win-arm64'
  | 'exhibit-linux-x64'
  | 'server'
  | 'seed'
  | 'admin'
  | 'sidecar';

export interface TargetMeta {
  id: TargetID;
  name: string;
  group: 'control' | 'exhibit' | 'backend';
  groupLabel: string;
  hint?: string;
  remoteOnly?: boolean;
  supportsRelease?: boolean;
  requiresMD5?: boolean;
}

export const TARGETS: TargetMeta[] = [
  { id: 'control-macos',     name: 'macOS Desktop (arm64)', group: 'control', groupLabel: '🎮 中控 App (Flutter)', supportsRelease: true },
  { id: 'control-android',   name: 'Android APK + AAB', group: 'control', groupLabel: '🎮 中控 App (Flutter)', hint: '校验 -3A MD5', requiresMD5: true },
  { id: 'control-ios',       name: 'iOS IPA (App Store)', group: 'control', groupLabel: '🎮 中控 App (Flutter)' },
  { id: 'control-win-x64',   name: 'Windows x64 + Inno', group: 'control', groupLabel: '🎮 中控 App (Flutter)', remoteOnly: true },

  { id: 'exhibit-osx-arm64', name: 'macOS arm64', group: 'exhibit', groupLabel: '🏛 展厅 App (.NET Avalonia)', supportsRelease: true },
  { id: 'exhibit-linux-x64', name: 'Linux x64 (Ubuntu 24.04)', group: 'exhibit', groupLabel: '🏛 展厅 App (.NET Avalonia)' },
  { id: 'exhibit-win-x64',   name: 'Windows x64 + Inno', group: 'exhibit', groupLabel: '🏛 展厅 App (.NET Avalonia)', remoteOnly: true },
  { id: 'exhibit-win-arm64', name: 'Windows arm64 + Inno', group: 'exhibit', groupLabel: '🏛 展厅 App (.NET Avalonia)', remoteOnly: true },

  { id: 'server',  name: 'Go server (linux/amd64)', group: 'backend', groupLabel: '🌐 后端 / 前端' },
  { id: 'admin',   name: '前端 admin dist', group: 'backend', groupLabel: '🌐 后端 / 前端' },
  { id: 'sidecar', name: 'SmartHome sidecar', group: 'backend', groupLabel: '🌐 后端 / 前端' },
  { id: 'seed',    name: 'Seed CLI', group: 'backend', groupLabel: '🌐 后端 / 前端' },
];

export function targetMeta(id: string): TargetMeta | undefined {
  return TARGETS.find((t) => t.id === id);
}

export function targetIcon(id: string): string {
  if (id.startsWith('control-android')) return '🤖';
  if (id.startsWith('control-ios')) return '📱';
  if (id.endsWith('-win-x64') || id.endsWith('-win-arm64')) return '🪟';
  if (id.endsWith('-linux-x64')) return '🐧';
  if (id.includes('macos') || id.includes('osx-arm64')) return '🍎';
  return '🛠';
}

const DISPLAY_NAMES: Record<string, string> = {
  'control-macos':     '中控 App · macOS',
  'control-android':   '中控 App · Android',
  'control-ios':       '中控 App · iOS',
  'control-win-x64':   '中控 App · Windows',
  'exhibit-osx-arm64': '展厅 App · macOS',
  'exhibit-linux-x64': '展厅 App · Linux',
  'exhibit-win-x64':   '展厅 App · Windows',
  'exhibit-win-arm64': '展厅 App · Windows ARM',
  'server':            'Go server',
  'admin':             '管理后台前端',
  'sidecar':           'SmartHome Sidecar',
  'seed':              'Seed CLI',
};

export function targetDisplayName(id: string): string {
  return DISPLAY_NAMES[id] ?? id;
}
