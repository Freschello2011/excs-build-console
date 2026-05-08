// xterm.js 行缓冲，订阅 build:log 事件流式渲染。颜色映射：
//   error→红 / warn→黄 / ok→绿 / build→蓝 / info→默认
import { useEffect, useRef } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { events, type BuildLogEvent } from '../../api/bindings';
import '@xterm/xterm/css/xterm.css';

interface Props {
  buildId?: string;
  height?: number;
}

const C_RESET = '\x1b[0m';
const C_RED = '\x1b[31m';
const C_GREEN = '\x1b[32m';
const C_YELLOW = '\x1b[33m';
const C_BLUE = '\x1b[34m';
const C_DIM = '\x1b[2m';

export function Terminal({ buildId, height = 360 }: Props) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const termRef = useRef<XTerm | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const disposerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!elRef.current) return;

    const term = new XTerm({
      fontFamily: '"SF Mono", "JetBrains Mono", Menlo, Consolas, monospace',
      fontSize: 12,
      lineHeight: 1.4,
      theme: {
        background: '#1e1e1e',
        foreground: '#d4d4d4',
        cursor: '#d4d4d4',
        black: '#1e1e1e',
      },
      convertEol: true,
      disableStdin: true,
      scrollback: 5000,
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(elRef.current);
    setTimeout(() => fit.fit(), 0);
    termRef.current = term;
    fitRef.current = fit;

    const onResize = () => fitRef.current?.fit();
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      term.dispose();
    };
  }, []);

  useEffect(() => {
    if (!termRef.current) return;
    termRef.current.clear();

    const dispose = events.onBuildLog((e: BuildLogEvent) => {
      if (buildId && e.buildId !== buildId) return;
      const ts = new Date(e.tsMs);
      const tsStr = `${ts.getHours().toString().padStart(2, '0')}:${ts.getMinutes().toString().padStart(2, '0')}:${ts.getSeconds().toString().padStart(2, '0')}`;
      const colored = colorize(e.text, e.level);
      termRef.current?.writeln(`${C_DIM}${tsStr}${C_RESET} ${colored}`);
    });
    disposerRef.current = dispose;

    return () => {
      disposerRef.current?.();
      disposerRef.current = null;
    };
  }, [buildId]);

  return (
    <div
      ref={elRef}
      style={{
        height,
        background: '#1e1e1e',
        borderRadius: 6,
        padding: 8,
        overflow: 'hidden',
      }}
    />
  );
}

function colorize(text: string, level: BuildLogEvent['level']): string {
  switch (level) {
    case 'error':
      return `${C_RED}${text}${C_RESET}`;
    case 'warn':
      return `${C_YELLOW}${text}${C_RESET}`;
    case 'ok':
      return `${C_GREEN}${text}${C_RESET}`;
    case 'build':
      return `${C_BLUE}${text}${C_RESET}`;
    default:
      return text;
  }
}
