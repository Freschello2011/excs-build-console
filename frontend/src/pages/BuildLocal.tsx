// BuildLocal 复刻 mockup/02-build-local.html：
//   左：按 group 列 target，每行 row 勾选 + 发布版 toggle + 跑按钮
//   右：实时进度（step list） + xterm 终端
//
// v0.1 简化：一次仅跑 1 个 target（mockup 多 target 行勾选需要顺序执行流，
// 留 README 已知差异）；勾多个 → 取第一个跑，warning 提示。
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Card,
  Typography,
  Space,
  Button,
  Checkbox,
  Switch,
  Row,
  Col,
  Tag,
  Steps,
  message,
  Alert,
} from 'antd';
import {
  PlayCircleFilled,
  StopOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
  LoadingOutlined,
  FolderOpenOutlined,
  CopyOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import { useSnapshotStore } from '../store/snapshotStore';
import { useBuildStore } from '../store/buildStore';
import { TARGETS, targetMeta, targetDisplayName } from '../api/targets';
import { Terminal } from '../components/Terminal/Terminal';
import { fmtDuration } from '../api/format';
import { api, parseErr } from '../api/bindings';

const { Title, Paragraph, Text } = Typography;

export function BuildLocalPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { snapshot, refresh } = useSnapshotStore();
  const { current, triggerLocal, cancel, startWatching } = useBuildStore();

  const [selected, setSelected] = useState<string[]>([]);
  const [releaseMode, setReleaseMode] = useState(false);

  useEffect(() => {
    void refresh();
    const stop = startWatching();
    return stop;
  }, [refresh, startWatching]);

  // 处理 Dashboard 跳转过来的 ?preselect= / ?release=
  useEffect(() => {
    const pre = params.get('preselect');
    if (pre) setSelected([pre]);
    if (params.get('release') === '1') setReleaseMode(true);
  }, [params]);

  const grouped = useMemo(() => {
    const out: Record<string, typeof TARGETS> = {};
    for (const t of TARGETS) {
      if (!out[t.groupLabel]) out[t.groupLabel] = [];
      out[t.groupLabel].push(t);
    }
    return out;
  }, []);

  const isRunning = current?.status === 'running';

  function inferVersion(targetId: string): string {
    const meta = targetMeta(targetId);
    if (!meta) return '';
    if (meta.group === 'control' && snapshot?.control?.raw) return snapshot.control.raw;
    if (meta.group === 'exhibit' && snapshot?.exhibit?.raw) return snapshot.exhibit.raw;
    return '0.0.0';
  }

  async function onRun() {
    if (selected.length === 0) {
      message.warning('请先勾选至少一个 target');
      return;
    }
    if (selected.length > 1) {
      message.info(`v0.1 仅跑第一个：${selected[0]}（多 target 顺序流见 README 已知差异）`);
    }
    const target = selected[0];
    const meta = targetMeta(target);
    if (meta?.remoteOnly) {
      message.error(`${target} 必须远程 Windows，去「远程 Windows」面板`);
      return;
    }
    if (releaseMode && !meta?.supportsRelease) {
      message.warning('该 target 不支持发布模式，将按普通模式跑');
    }
    try {
      await triggerLocal(target, inferVersion(target), releaseMode && (meta?.supportsRelease ?? false));
    } catch (e: any) {
      message.error(parseErr(e).message);
    }
  }

  async function onCancel() {
    if (!current) return;
    await cancel(current.id);
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            本机构建
          </Title>
          <Paragraph type="secondary" style={{ margin: 0, fontSize: 13 }}>
            选构建目标 → 跑构建 → 出安装包。底层调用项目里的发布脚本。
          </Paragraph>
        </div>
      </div>

      <Row gutter={16}>
        <Col xs={24} md={10}>
          <Card title="🎯 选择 target" size="small" extra={<Text type="secondary" style={{ fontSize: 12 }}>已选 {selected.length}</Text>}>
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              {Object.entries(grouped).map(([group, items]) => (
                <div key={group}>
                  <div
                    style={{
                      fontSize: 12,
                      color: 'rgba(0,0,0,0.45)',
                      textTransform: 'uppercase',
                      letterSpacing: 0.5,
                      marginBottom: 6,
                    }}
                  >
                    {group}
                  </div>
                  <Space direction="vertical" style={{ width: '100%' }} size="small">
                    {items.map((t) => {
                      const checked = selected.includes(t.id);
                      return (
                        <label
                          key={t.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            padding: '8px 12px',
                            border: '1px solid',
                            borderColor: checked ? '#1677ff' : '#f0f0f0',
                            borderRadius: 6,
                            background: checked ? '#e6f4ff' : '#ffffff',
                            cursor: t.remoteOnly ? 'not-allowed' : 'pointer',
                            opacity: t.remoteOnly ? 0.5 : 1,
                          }}
                        >
                          <Checkbox
                            checked={checked}
                            disabled={t.remoteOnly || isRunning}
                            onChange={(e) => {
                              if (e.target.checked) setSelected([...selected, t.id]);
                              else setSelected(selected.filter((s) => s !== t.id));
                            }}
                          />
                          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <span style={{ fontSize: 13, fontWeight: 500 }}>{targetDisplayName(t.id)}</span>
                            <span
                              className="mono"
                              style={{
                                fontSize: 11,
                                color: 'rgba(0,0,0,0.45)',
                              }}
                            >
                              {t.id} · {t.name}
                            </span>
                          </span>
                          {t.hint && <span style={{ fontSize: 11, color: 'rgba(0,0,0,0.45)' }}>{t.hint}</span>}
                          {t.remoteOnly && <Tag color="default">远程 only</Tag>}
                        </label>
                      );
                    })}
                  </Space>
                </div>
              ))}

              <Card size="small" style={{ background: '#fffbe6', borderColor: '#ffe58f' }}>
                <Space>
                  <Switch checked={releaseMode} onChange={setReleaseMode} disabled={isRunning} />
                  <Text strong>发布版</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    macOS target 自动签名 + 公证 + dmg · 2-3 分钟 / 个
                  </Text>
                </Space>
              </Card>

              <Space style={{ width: '100%' }}>
                <Button
                  type="primary"
                  size="large"
                  icon={<PlayCircleFilled />}
                  onClick={onRun}
                  disabled={isRunning || selected.length === 0}
                  block
                >
                  {isRunning ? `运行中…` : `▶ 跑 ${selected.length || ''} 个 target`}
                </Button>
                <Button icon={<StopOutlined />} disabled={!isRunning} onClick={onCancel}>
                  取消
                </Button>
              </Space>
            </Space>
          </Card>
        </Col>

        <Col xs={24} md={14}>
          <Card
            title="📊 实时进度"
            size="small"
            extra={current ? <RunStatus current={current} /> : <Text type="secondary" style={{ fontSize: 12 }}>暂无运行</Text>}
          >
            {current ? (
              <>
                <Steps
                  direction="vertical"
                  size="small"
                  current={current.steps.findIndex((s) => s.status === 'running')}
                  status={
                    current.status === 'failed' ? 'error' : current.status === 'cancelled' ? 'error' : 'process'
                  }
                  items={current.steps.map((s) => ({
                    title: s.title,
                    description:
                      s.status === 'done' && s.startedAtMs && s.endedAtMs
                        ? `${fmtDuration(s.endedAtMs - s.startedAtMs)} · 完成`
                        : s.status === 'running'
                          ? '运行中…'
                          : s.status === 'failed'
                            ? `❌ ${s.msg ?? ''}`
                            : s.status === 'skipped'
                              ? '⏭ 跳过'
                              : '待执行',
                    icon:
                      s.status === 'running' ? (
                        <LoadingOutlined />
                      ) : s.status === 'done' ? (
                        <CheckCircleFilled style={{ color: '#52c41a' }} />
                      ) : s.status === 'failed' ? (
                        <CloseCircleFilled style={{ color: '#ff4d4f' }} />
                      ) : undefined,
                  }))}
                />
                {current.status === 'failed' && current.errorMsg && (
                  <>
                    <Alert
                      type="error"
                      showIcon
                      message="构建失败"
                      description={
                        <>
                          <div>{parseErr(current.errorMsg).message}</div>
                          {parseErr(current.errorMsg).details && (
                            <details style={{ marginTop: 8 }}>
                              <summary style={{ cursor: 'pointer', fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>
                                诊断信息（给开发者）
                              </summary>
                              <pre style={{ marginTop: 4, fontSize: 11, whiteSpace: 'pre-wrap' }}>
                                {parseErr(current.errorMsg).code} · {parseErr(current.errorMsg).details}
                              </pre>
                            </details>
                          )}
                        </>
                      }
                      style={{ marginTop: 12 }}
                    />
                    <FailureSuggestion errorMsg={current.errorMsg} buildId={current.id} navigate={navigate} />
                  </>
                )}
                {current.status === 'success' && current.artifactPath && (
                  <Alert
                    type="success"
                    showIcon
                    message="构建成功"
                    description={
                      <>
                        <div className="mono" style={{ fontSize: 12, marginBottom: 8 }}>
                          {current.artifactPath}（{fmtDuration(current.durationMs)}）
                        </div>
                        <Space wrap>
                          <Button
                            size="small"
                            icon={<FolderOpenOutlined />}
                            onClick={async () => {
                              try {
                                await api.fs.revealInFinder(current.artifactPath!);
                              } catch (e: any) {
                                message.error(parseErr(e).message);
                              }
                            }}
                          >
                            在 Finder 中显示
                          </Button>
                          <Button
                            size="small"
                            icon={<CopyOutlined />}
                            onClick={() => {
                              navigator.clipboard?.writeText(current.artifactPath!);
                              message.success('路径已复制');
                            }}
                          >
                            复制路径
                          </Button>
                          <Button
                            size="small"
                            icon={<FileTextOutlined />}
                            onClick={() => navigate(`/history?id=${current.id}`)}
                          >
                            看完整日志
                          </Button>
                        </Space>
                      </>
                    }
                    style={{ marginTop: 12 }}
                  />
                )}
              </>
            ) : (
              <Text type="secondary">尚未触发构建。勾选 target 后点 ▶。</Text>
            )}

            <div style={{ marginTop: 16 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                📟 子进程输出（xterm 流）
              </Text>
              <div style={{ marginTop: 6 }}>
                <Terminal buildId={current?.id} height={320} />
              </div>
            </div>
          </Card>
        </Col>
      </Row>
    </Space>
  );
}

// FailureSuggestion —— 按 errorCode 给受众路由式建议（"下一步该怎么办"），
// 而不是把堆栈摘要贴脸上。所有未知 code 走通用文案。
function FailureSuggestion({
  errorMsg,
  buildId,
  navigate,
}: {
  errorMsg: string;
  buildId: string;
  navigate: ReturnType<typeof useNavigate>;
}) {
  const { code, message: msg } = parseErr(errorMsg);
  let title = '建议下一步';
  let body: React.ReactNode = null;
  let action: React.ReactNode = null;

  switch (code) {
    case 'CRED_MD5_MISMATCH':
      title = 'Android 签名 MD5 与备案值不一致';
      body = '请到「凭证管理」核对 Android keystore 备案 MD5；或检查 09-deploy/secrets/key.properties 指向是否正确。';
      action = <Button size="small" type="primary" onClick={() => navigate('/credentials')}>去凭证管理</Button>;
      break;
    case 'HOST_NOT_READY':
      title = '远程主机未通过健康检查';
      body = '在「远程 Windows」面板里点「健康检查」按钮，按红色 ❌ 标签的提示处理。';
      action = <Button size="small" type="primary" onClick={() => navigate('/build-remote')}>去远程 Windows</Button>;
      break;
    case 'TARGET_REQUIRES_HOST':
      title = '该 target 需要 Windows 电脑构建';
      body = '请先到「远程 Windows」面板添加一台 Windows 主机，再触发该 target。';
      action = <Button size="small" type="primary" onClick={() => navigate('/build-remote?addHost=1')}>去添加主机</Button>;
      break;
    case 'CRED_MISSING':
    case 'CRED_INVALID':
      title = '缺少或非法的签名凭证';
      body = '请在「凭证管理」录入完整的签名密钥后重试。';
      action = <Button size="small" type="primary" onClick={() => navigate('/credentials')}>去凭证管理</Button>;
      break;
    case 'VERSION_INVALID':
    case 'VERSION_MISMATCH':
      title = '版本号格式或来源不一致';
      body = '检查中控 pubspec.yaml 的 `version: 1.0.0+N` 或展厅 csproj 的 `<Version>` 值，确保格式合法。';
      break;
    default:
      title = '未识别的错误';
      body = '复制下方错误摘要发给开发者协助排查；点「📋 复制错误摘要」一键拷贝。';
      action = (
        <Button
          size="small"
          icon={<CopyOutlined />}
          onClick={() => {
            navigator.clipboard?.writeText(`build ${buildId} failed: ${errorMsg}`);
            message.success('已复制');
          }}
        >
          复制错误摘要
        </Button>
      );
  }

  return (
    <Alert
      type="info"
      showIcon
      message={`💡 ${title}`}
      description={
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          <span>{body}</span>
          {!body && msg && <span style={{ color: 'rgba(0,0,0,0.45)' }}>{msg}</span>}
          {action}
        </Space>
      }
      style={{ marginTop: 8 }}
    />
  );
}

function RunStatus({ current }: { current: NonNullable<ReturnType<typeof useBuildStore.getState>['current']> }) {
  const dur = current.durationMs ?? Date.now() - current.startedAtMs;
  if (current.status === 'running') {
    return (
      <Tag color="processing" icon={<LoadingOutlined />}>
        运行中 · 已 {fmtDuration(dur)}
      </Tag>
    );
  }
  if (current.status === 'success') return <Tag color="success">成功 · {fmtDuration(dur)}</Tag>;
  if (current.status === 'failed') return <Tag color="error">失败 · {fmtDuration(dur)}</Tag>;
  if (current.status === 'cancelled') return <Tag color="default">已取消</Tag>;
  return null;
}
