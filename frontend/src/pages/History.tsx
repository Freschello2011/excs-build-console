// History 复刻 mockup/05-history.html：
//   1. 过滤栏（pill 按 group + 失败 + 时间窗，搜索 input）
//   2. 时间线：按 day 分组，每行 dot/time/target/meta/tag/重跑
//   3. 失败行可展开诊断
import { useEffect, useMemo, useState } from 'react';
import {
  Card,
  Typography,
  Space,
  Button,
  Tag,
  Empty,
  Input,
  Modal,
  Alert,
  Collapse,
  Popconfirm,
} from 'antd';
import { ReloadOutlined, FileSearchOutlined } from '@ant-design/icons';
import { useBuildStore } from '../store/buildStore';
import { parseErr, type Build } from '../api/bindings';
import { fmtDuration, fmtBytes, fmtDate } from '../api/format';
import { targetDisplayName } from '../api/targets';

const { Title, Paragraph, Text } = Typography;

type FilterKind = 'all' | 'failed' | 'control' | 'exhibit' | 'remote' | 'recent7';

const PILL_OPTIONS: { key: FilterKind; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'failed', label: '仅失败' },
  { key: 'control', label: '中控' },
  { key: 'exhibit', label: '展厅' },
  { key: 'remote', label: '远程 Win' },
  { key: 'recent7', label: '最近 7 天' },
];

export function HistoryPage() {
  const { history, total, loadHistory, triggerLocal, triggerRemote } = useBuildStore();
  const [pill, setPill] = useState<FilterKind>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    void loadHistory(200);
  }, [loadHistory]);

  const filtered = useMemo(() => {
    let arr = history.slice();
    if (pill === 'failed') arr = arr.filter((b) => b.status === 'failed');
    if (pill === 'control') arr = arr.filter((b) => b.target.startsWith('control-'));
    if (pill === 'exhibit') arr = arr.filter((b) => b.target.startsWith('exhibit-'));
    if (pill === 'remote') arr = arr.filter((b) => !!b.hostName);
    if (pill === 'recent7') {
      const since = Date.now() - 7 * 24 * 3600 * 1000;
      arr = arr.filter((b) => b.startedAtMs >= since);
    }
    const q = search.trim().toLowerCase();
    if (q) arr = arr.filter((b) => b.target.toLowerCase().includes(q) || (b.version ?? '').toLowerCase().includes(q) || (b.id ?? '').toLowerCase().includes(q));
    return arr;
  }, [history, pill, search]);

  const grouped = useMemo(() => {
    const out: Record<string, Build[]> = {};
    for (const b of filtered) {
      const k = fmtDate(b.startedAtMs);
      if (!out[k]) out[k] = [];
      out[k].push(b);
    }
    return out;
  }, [filtered]);

  const counts = useMemo(() => {
    const recent7Since = Date.now() - 7 * 24 * 3600 * 1000;
    return {
      all: history.length,
      failed: history.filter((b) => b.status === 'failed').length,
      control: history.filter((b) => b.target.startsWith('control-')).length,
      exhibit: history.filter((b) => b.target.startsWith('exhibit-')).length,
      remote: history.filter((b) => !!b.hostName).length,
      recent7: history.filter((b) => b.startedAtMs >= recent7Since).length,
    };
  }, [history]);

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            构建历史
          </Title>
          <Paragraph type="secondary" style={{ margin: 0, fontSize: 13 }}>
            历次构建记录 — 可按目标 / 版本号搜索，失败行可展开诊断。
          </Paragraph>
        </div>
        <Space>
          <Button size="small" icon={<ReloadOutlined />} onClick={() => loadHistory(200)}>
            刷新
          </Button>
        </Space>
      </div>

      <Card size="small">
        <Space wrap style={{ width: '100%' }}>
          <Text type="secondary" style={{ fontSize: 12 }}>筛选：</Text>
          {PILL_OPTIONS.map((o) => (
            <Tag.CheckableTag
              key={o.key}
              checked={pill === o.key}
              onChange={() => setPill(o.key)}
              style={{ padding: '4px 12px', borderRadius: 16 }}
            >
              {o.label}
              {o.key in counts ? ` (${counts[o.key as keyof typeof counts]})` : ''}
            </Tag.CheckableTag>
          ))}
          <Input.Search
            allowClear
            placeholder="🔍 按 target / 版本号 / ID 搜索"
            style={{ width: 240, marginLeft: 'auto' }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Space>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <Empty description={total === 0 ? '尚无构建记录' : '当前筛选下无结果'} />
        </Card>
      ) : (
        Object.entries(grouped).map(([day, items]) => (
          <Card key={day} title={`${day} · ${items.length} 项`} size="small">
            <Space direction="vertical" style={{ width: '100%' }} size={6}>
              {items.map((b) => (
                <BuildRow
                  key={b.id}
                  build={b}
                  onRerun={() =>
                    b.hostName
                      ? triggerRemote(b.hostName, b.target, b.version)
                      : triggerLocal(b.target, b.version, b.releaseMode)
                  }
                />
              ))}
            </Space>
          </Card>
        ))
      )}
    </Space>
  );
}

function estimateMinutes(durationMs?: number): string {
  if (!durationMs || durationMs <= 0) return '几';
  const m = Math.max(1, Math.round(durationMs / 60000));
  return String(m);
}

function BuildRow({ build: b, onRerun }: { build: Build; onRerun: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const isFail = b.status === 'failed';
  // 成功行也允许"详情"展开 —— ux-minor #8。复用同一 expand state；样式按 isFail 改色。

  return (
    <div
      style={{
        background: '#ffffff',
        border: `1px solid ${isFail ? '#ffccc7' : '#f0f0f0'}`,
        borderRadius: 6,
        padding: 12,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '24px 80px 1fr auto auto', gap: 12, alignItems: 'center' }}>
        <span
          style={{
            display: 'inline-block',
            width: 8,
            height: 8,
            borderRadius: '50%',
            background:
              b.status === 'success' ? '#52c41a' : b.status === 'failed' ? '#ff4d4f' : b.status === 'cancelled' ? '#faad14' : '#1677ff',
          }}
        />
        <span className="mono" style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>
          {new Date(b.startedAtMs).toTimeString().slice(0, 8)}
        </span>
        <div>
          <div style={{ fontWeight: 500 }}>
            {targetDisplayName(b.target)}
            {b.hostName && <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>@ {b.hostName}</Text>}
            {b.releaseMode && <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>(发布版)</Text>}
          </div>
          <div className="mono" style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>
            {b.target} · {b.version} · {fmtDuration(b.durationMs)}
            {b.artifactPath && ` · ${b.artifactPath} (${fmtBytes(b.artifactSize)})`}
            {b.errorMsg && ` · ❌ ${parseErr(b.errorMsg).message.split('\n')[0].slice(0, 80)}`}
          </div>
        </div>
        <Tag
          color={
            b.status === 'success' ? 'success' : b.status === 'failed' ? 'error' : b.status === 'cancelled' ? 'warning' : 'processing'
          }
        >
          {b.status === 'success' ? '成功' : b.status === 'failed' ? '失败' : b.status === 'cancelled' ? '取消' : '运行中'}
        </Tag>
        <Space size={4}>
          <Popconfirm
            title={`重跑 ${targetDisplayName(b.target)}？`}
            description={`将启动新一次完整构建（约 ${estimateMinutes(b.durationMs)} 分钟）。`}
            okText="重跑"
            cancelText="取消"
            onConfirm={onRerun}
          >
            <Button size="small" icon={<ReloadOutlined />}>
              重跑
            </Button>
          </Popconfirm>
          <Button size="small" icon={<FileSearchOutlined />} onClick={() => setExpanded(!expanded)}>
            {isFail ? '诊断' : '详情'}
          </Button>
        </Space>
      </div>

      {expanded && (
        <Collapse defaultActiveKey={['detail']} style={{ marginTop: 4 }}>
          <Collapse.Panel header={isFail ? '失败诊断' : '构建详情'} key="detail">
            {isFail && (
              <Alert
                type="error"
                showIcon
                message={parseErr(b.errorMsg ?? '').message || '无错误信息'}
                description={
                  parseErr(b.errorMsg ?? '').details && (
                    <details>
                      <summary style={{ cursor: 'pointer', fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>
                        诊断信息（给开发者）
                      </summary>
                      <pre style={{ marginTop: 4, fontSize: 11, whiteSpace: 'pre-wrap' }}>
                        {parseErr(b.errorMsg ?? '').code} · {parseErr(b.errorMsg ?? '').details}
                      </pre>
                    </details>
                  )
                }
              />
            )}
            {!isFail && b.artifactPath && (
              <Alert
                type="success"
                showIcon
                message={`产物：${b.artifactPath} (${fmtBytes(b.artifactSize)})`}
              />
            )}
            <Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0, fontSize: 12 }}>
              ID: <code>{b.id}</code> · 日志：<code>{b.logFilePath}</code>
            </Paragraph>
            <Paragraph type="secondary" style={{ marginTop: 4, marginBottom: 0, fontSize: 12 }}>
              步骤数: {b.steps?.length ?? 0}（如需查 step 详情，刷新 Build.FindByID 拉全量）
            </Paragraph>
            <Space style={{ marginTop: 8 }} size={6}>
              <Button
                size="small"
                onClick={() => {
                  const summary = isFail
                    ? `build ${b.id} (${b.target}) failed: ${b.errorMsg}`
                    : `build ${b.id} (${b.target}) ✅ → ${b.artifactPath} (${fmtBytes(b.artifactSize)})`;
                  navigator.clipboard?.writeText(summary);
                  Modal.success({ content: '已复制到剪贴板，可粘给 Claude' });
                }}
              >
                📋 抄给 Claude
              </Button>
              <Button
                size="small"
                onClick={() => {
                  navigator.clipboard?.writeText(b.logFilePath ?? '');
                  Modal.success({ content: '日志路径已复制' });
                }}
              >
                📂 复制日志路径
              </Button>
            </Space>
          </Collapse.Panel>
        </Collapse>
      )}
    </div>
  );
}
