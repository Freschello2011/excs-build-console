// BuildRemote 复刻 mockup/03-build-remote-windows.html：
//   1. host 卡片网格（含健康检查 chip）+ 添加 host modal
//   2. 触发面板（select target + version + 跑）
//   3. 当前任务流程图（step list） + xterm 终端
//   4. 安全提示 banner
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Card,
  Typography,
  Space,
  Button,
  Row,
  Col,
  Select,
  Input,
  Tag,
  Modal,
  Form,
  Steps,
  Alert,
  message,
  Empty,
  Popconfirm,
  Popover,
  Switch,
} from 'antd';
import {
  PlusOutlined,
  PlayCircleFilled,
  ReloadOutlined,
  LoadingOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
  DeleteOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons';
import { BrowserOpenURL } from '../../wailsjs/runtime/runtime';
import { useHostStore } from '../store/hostStore';
import { useBuildStore } from '../store/buildStore';
import { useSnapshotStore } from '../store/snapshotStore';
import { TARGETS, targetMeta } from '../api/targets';
import { Terminal } from '../components/Terminal/Terminal';
import { fmtDuration } from '../api/format';
import { parseErr } from '../api/bindings';

const { Title, Paragraph, Text } = Typography;

const REMOTE_TARGETS = TARGETS.filter((t) => t.remoteOnly);

export function BuildRemotePage() {
  const { items: hosts, refresh, save, remove, healthCheck } = useHostStore();
  const { current, triggerRemote, startWatching } = useBuildStore();
  const { snapshot, refresh: refreshSnap } = useSnapshotStore();

  const [params, setParams] = useSearchParams();
  const [selectedHost, setSelectedHost] = useState<string>('');
  const [target, setTarget] = useState<string>(REMOTE_TARGETS[0]?.id ?? '');
  const [versionOverride, setVersionOverride] = useState<string>('');
  const [addOpen, setAddOpen] = useState(false);
  const [hcLoading, setHcLoading] = useState<string>('');
  const [stepIdx, setStepIdx] = useState(0);
  const [form] = Form.useForm();
  const useAgent = Form.useWatch('useAgent', form) ?? true;

  useEffect(() => {
    void refresh();
    void refreshSnap();
    const stop = startWatching();
    return stop;
  }, [refresh, refreshSnap, startWatching]);

  useEffect(() => {
    if (!selectedHost && hosts.length > 0) setSelectedHost(hosts[0].name);
  }, [hosts, selectedHost]);

  // Dashboard 跳过来：?addHost=1 自动开 modal；?preselectTarget=… 预选 target
  useEffect(() => {
    const pre = params.get('preselectTarget');
    if (pre && REMOTE_TARGETS.find((t) => t.id === pre)) setTarget(pre);
    // ?addHost=1 仅在尚无 host 时自动开 modal（已配置过的用户不被打扰）
    if (params.get('addHost') === '1' && hosts.length === 0) {
      setAddOpen(true);
      setStepIdx(0);
      const next = new URLSearchParams(params);
      next.delete('addHost');
      setParams(next, { replace: true });
    }
  }, [params, setParams, hosts.length]);

  const inferredVersion = useMemo(() => {
    const meta = targetMeta(target);
    if (!meta) return '';
    if (meta.group === 'control' && snapshot?.control?.raw) return snapshot.control.raw;
    if (meta.group === 'exhibit' && snapshot?.exhibit?.raw) return snapshot.exhibit.raw;
    return '0.0.0';
  }, [target, snapshot]);

  const isRunning = current?.status === 'running';

  // 3 步向导每步要校验的字段
  const STEP_FIELDS: string[][] = [
    ['name', 'user', 'address'],
    ['useAgent', 'keyPathRef'],
    ['remoteWorkdir'],
  ];

  async function onStepNext() {
    try {
      await form.validateFields(STEP_FIELDS[stepIdx]);
      setStepIdx(stepIdx + 1);
    } catch (e: any) {
      if (e?.errorFields) return;
      message.error(parseErr(e).message);
    }
  }

  async function onAdd() {
    try {
      const v = await form.validateFields();
      const name = v.name;
      await save({
        name,
        address: v.address,
        user: v.user,
        keyPathRef: v.useAgent ? '' : (v.keyPathRef ?? '').trim(),
        remoteWorkdir: v.remoteWorkdir,
        pwshPath: v.pwshPath || 'pwsh.exe',
        isccPath: v.isccPath || 'auto',
      });
      setAddOpen(false);
      form.resetFields();
      setStepIdx(0);
      // 保存成功后自动跑一次健康检查，受众无需自己再点
      message.success(`${name} 已添加，正在跑健康检查…`);
      void onHc(name);
    } catch (e: any) {
      if (e?.errorFields) return;
      message.error(parseErr(e).message);
    }
  }

  async function onHc(name: string) {
    setHcLoading(name);
    try {
      await healthCheck(name);
      message.success(`${name} 健康检查完成`);
    } catch (e: any) {
      message.error(parseErr(e).message);
    } finally {
      setHcLoading('');
    }
  }

  async function onTrigger() {
    if (!selectedHost) {
      message.warning('选个 host');
      return;
    }
    try {
      await triggerRemote(selectedHost, target, versionOverride || inferredVersion);
    } catch (e: any) {
      message.error(parseErr(e).message);
    }
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            远程 Windows
          </Title>
          <Paragraph type="secondary" style={{ margin: 0, fontSize: 13 }}>
            通过 SSH 让一台 Windows 电脑帮我们打 .exe 安装包，构建完自动拉回本机。
          </Paragraph>
        </div>
        <Button icon={<PlusOutlined />} size="small" onClick={() => setAddOpen(true)}>
          新增 Host
        </Button>
      </div>

      <Card
        title={`🖥 Windows 主机（${hosts.length}）`}
        size="small"
        extra={<Text type="secondary" style={{ fontSize: 12 }}>SSH key 仅存路径，私钥本体在 Keychain</Text>}
      >
        {hosts.length === 0 ? (
          <Empty description="尚无 host 配置，点右上角「新增」">
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setAddOpen(true)}>
              新增 Host
            </Button>
          </Empty>
        ) : (
          <Row gutter={[12, 12]}>
            {hosts.map((h) => {
              const sel = h.name === selectedHost;
              const ok = h.health?.ready;
              return (
                <Col key={h.name} xs={24} sm={12} lg={8}>
                  <Card
                    size="small"
                    onClick={() => setSelectedHost(h.name)}
                    style={{
                      cursor: 'pointer',
                      borderColor: sel ? '#1677ff' : '#f0f0f0',
                      background: sel ? '#e6f4ff' : '#ffffff',
                    }}
                  >
                    <Space direction="vertical" size={4} style={{ width: '100%' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <strong>{h.name}</strong>
                        <Tag color={ok ? 'success' : 'default'}>{ok ? '在线' : '离线/未检'}</Tag>
                      </div>
                      <Text type="secondary" className="mono" style={{ fontSize: 12 }}>
                        {h.user}@{h.address}
                      </Text>
                      <Text type="secondary" className="mono" style={{ fontSize: 11 }}>
                        {h.remoteWorkdir}
                      </Text>
                      <Space size={6} wrap style={{ fontSize: 11 }}>
                        <HealthChip kind="ssh" r={h.health?.ssh} />
                        <HealthChip kind="ping" r={h.health?.ping} />
                        <HealthChip kind="iscc" r={h.health?.iscc} />
                        <HealthChip kind="pwsh" r={h.health?.pwsh} />
                      </Space>
                      <Space size="small" style={{ marginTop: 4 }}>
                        <Button
                          size="small"
                          icon={<ReloadOutlined />}
                          loading={hcLoading === h.name}
                          onClick={(e) => {
                            e.stopPropagation();
                            void onHc(h.name);
                          }}
                        >
                          健康检查
                        </Button>
                        <Popconfirm title={`删除 ${h.name}？`} onConfirm={() => remove(h.name)}>
                          <Button size="small" danger icon={<DeleteOutlined />} onClick={(e) => e.stopPropagation()} />
                        </Popconfirm>
                      </Space>
                    </Space>
                  </Card>
                </Col>
              );
            })}
          </Row>
        )}
      </Card>

      {selectedHost && (
        <Card title={`⚡ 触发构建 — ${selectedHost}`} size="small">
          <Row gutter={12} align="bottom">
            <Col flex="auto">
              <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', marginBottom: 4 }}>Target</div>
              <Select
                style={{ width: '100%' }}
                value={target}
                onChange={setTarget}
                disabled={isRunning}
                options={REMOTE_TARGETS.map((t) => ({ value: t.id, label: `${t.name}（${t.id}）` }))}
              />
            </Col>
            <Col style={{ width: 160 }}>
              <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', marginBottom: 4 }}>App 版本号</div>
              <Input
                className="mono"
                value={versionOverride || inferredVersion}
                onChange={(e) => setVersionOverride(e.target.value)}
                placeholder={inferredVersion}
                disabled={isRunning}
              />
              <div style={{ fontSize: 11, color: 'rgba(0,0,0,0.45)', marginTop: 4 }}>默认从源文件读</div>
            </Col>
            <Col>
              <Button type="primary" size="large" icon={<PlayCircleFilled />} onClick={onTrigger} disabled={isRunning}>
                {isRunning ? '运行中…' : '触发构建'}
              </Button>
            </Col>
          </Row>
        </Card>
      )}

      {current?.hostName && (
        <Card title={`🔄 当前任务 — ${current.target}`} size="small" extra={<RunStatus current={current} />}>
          <Steps
            direction="horizontal"
            size="small"
            current={current.steps.findIndex((s) => s.status === 'running')}
            items={current.steps.map((s) => ({
              title: s.title,
              description:
                s.status === 'done' && s.startedAtMs && s.endedAtMs
                  ? fmtDuration(s.endedAtMs - s.startedAtMs)
                  : s.status === 'running'
                    ? '…'
                    : s.status === 'failed'
                      ? '失败'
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
            <Alert
              type="error"
              showIcon
              message="远程构建失败"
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
          )}
          <div style={{ marginTop: 16 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>📟 SSH 流</Text>
            <div style={{ marginTop: 6 }}>
              <Terminal buildId={current.id} height={300} />
            </div>
          </div>
        </Card>
      )}

      <Alert
        type="info"
        showIcon
        message="纯 SSH，零 git。"
        description="工具只走 SSH/SCP/rsync 触发 Inno Setup，不调用 git pull / push；远程 workdir 与远程机自身的 005-ExCS/ 仓完全隔离。"
      />

      <Modal
        title="新增 Windows 主机"
        open={addOpen}
        onCancel={() => { setAddOpen(false); setStepIdx(0); }}
        width={640}
        destroyOnClose
        footer={
          <Space>
            <Button onClick={() => { setAddOpen(false); setStepIdx(0); }}>取消</Button>
            {stepIdx > 0 && <Button onClick={() => setStepIdx(stepIdx - 1)}>上一步</Button>}
            {stepIdx < 2 ? (
              <Button type="primary" onClick={onStepNext}>下一步</Button>
            ) : (
              <Button type="primary" onClick={onAdd}>保存并健康检查</Button>
            )}
          </Space>
        }
      >
        <Steps
          size="small"
          current={stepIdx}
          style={{ marginBottom: 24 }}
          items={[
            { title: '主机基本' },
            { title: 'SSH 连接' },
            { title: '远程环境' },
          ]}
        />
        <Form form={form} layout="vertical" initialValues={{ useAgent: true, pwshPath: 'pwsh.exe', isccPath: 'auto' }}>
          {/* Step 1：主机基本 */}
          <div style={{ display: stepIdx === 0 ? 'block' : 'none' }}>
            <Form.Item label="名称（自己取一个好记的）" name="name" rules={[{ required: true, message: '名称必填' }]}>
              <Input placeholder="例：办公室 Beelink / 现场打包机" />
            </Form.Item>
            <Form.Item label="远程电脑用户名" name="user" rules={[{ required: true, message: '用户名必填' }]}>
              <Input className="mono" placeholder="例：ryanq / Administrator" />
            </Form.Item>
            <Form.Item label="远程电脑地址" name="address" rules={[{ required: true, message: '地址必填' }]} extra="局域网 IP 或域名；不带端口默认 22">
              <Input className="mono" placeholder="例：192.168.50.155 或 192.168.50.155:22" />
            </Form.Item>
          </div>

          {/* Step 2：SSH 连接 */}
          <div style={{ display: stepIdx === 1 ? 'block' : 'none' }}>
            <Alert
              type="info"
              showIcon
              message="默认走系统 ssh-agent（macOS 自带）"
              description="一般无需改 — 你平时用 ssh 命令能登上去，这里就能登上去。"
              style={{ marginBottom: 16 }}
            />
            <Form.Item label="走 ssh-agent" name="useAgent" valuePropName="checked">
              <Switch checkedChildren="开（推荐）" unCheckedChildren="关" />
            </Form.Item>
            {!useAgent && (
              <Form.Item
                label="SSH 私钥路径"
                name="keyPathRef"
                rules={[{ required: true, message: 'agent 关闭时必须填 key 路径' }]}
                extra="仅当 ssh-agent 不可用时才需要填"
              >
                <Input className="mono" placeholder="~/.ssh/id_ed25519" />
              </Form.Item>
            )}
          </div>

          {/* Step 3：远程环境 */}
          <div style={{ display: stepIdx === 2 ? 'block' : 'none' }}>
            <Form.Item label="远程工作目录" name="remoteWorkdir" rules={[{ required: true, message: '远程工作目录必填' }]} extra="本工具会把源码 rsync 到这里跑构建；用 Windows 风格路径">
              <Input className="mono" placeholder="C:/Users/ryanq/ExCS-build/" />
            </Form.Item>
            <Alert
              type="info"
              showIcon
              message="保存后会自动跑健康检查"
              description={(
                <span>
                  确认远程电脑装好 PowerShell 7 + Inno Setup 6。检查失败的话点对应的红色 ❌ 标签会有处理建议；
                  也可以先去
                  <Button type="link" size="small" style={{ paddingLeft: 4, paddingRight: 4 }} onClick={() => BrowserOpenURL('https://jrsoftware.org/isdl.php')}>下载 Inno Setup 6</Button>
                  /
                  <Button type="link" size="small" style={{ paddingLeft: 4, paddingRight: 4 }} onClick={() => BrowserOpenURL('https://github.com/PowerShell/PowerShell/releases/latest')}>下载 PowerShell 7</Button>。
                </span>
              )}
              style={{ marginBottom: 16 }}
            />
            <details>
              <summary style={{ cursor: 'pointer', fontSize: 12, color: 'rgba(0,0,0,0.45)', marginBottom: 8 }}>
                进阶：自定义工具路径（一般不用动）
              </summary>
              <Form.Item label="PowerShell 路径" name="pwshPath" extra="默认 pwsh.exe（PowerShell 7）；老机器可改 powershell.exe">
                <Input className="mono" />
              </Form.Item>
              <Form.Item label="ISCC 路径" name="isccPath" extra="auto = 自动从注册表找；找不到时改成显式路径">
                <Input className="mono" placeholder={String.raw`auto / C:\Program Files (x86)\Inno Setup 6\ISCC.exe`} />
              </Form.Item>
            </details>
          </div>
        </Form>
      </Modal>
    </Space>
  );
}

type HealthChipKind = 'ssh' | 'ping' | 'iscc' | 'pwsh';

const CHIP_LABEL: Record<HealthChipKind, string> = {
  ssh: '远程连接',
  ping: '网络',
  iscc: '安装包工具',
  pwsh: 'PowerShell',
};

// 失败 popover 内的「下一步该怎么办」提示。受众不懂术语，直接给行动指令。
const CHIP_HINT: Record<HealthChipKind, { text: string; linkLabel?: string; linkUrl?: string }> = {
  ssh: {
    text: '远程电脑无法登录。检查地址 / 用户 / SSH 私钥是否正确；防火墙是否放行 22 端口。',
  },
  ping: {
    text: '网络不通。先在本机 ping 一下远程电脑的 IP；公司网可能要走 VPN。',
  },
  iscc: {
    text: '远程电脑找不到 Inno Setup（用来打 .exe 安装包）。请到远程电脑安装 Inno Setup 6，然后再点一次「健康检查」。',
    linkLabel: '下载 Inno Setup 6',
    linkUrl: 'https://jrsoftware.org/isdl.php',
  },
  pwsh: {
    text: '远程电脑找不到 PowerShell 7（pwsh.exe）。请到远程电脑安装 PowerShell 7，或在主机配置里改成 powershell.exe（旧版 5.x）。',
    linkLabel: '下载 PowerShell 7',
    linkUrl: 'https://github.com/PowerShell/PowerShell/releases/latest',
  },
};

function HealthChip({ kind, r }: { kind: HealthChipKind; r?: { ok: boolean; detail?: string; error?: string } | null }) {
  const label = CHIP_LABEL[kind];
  if (!r) return <Tag>{label} · 未检</Tag>;
  if (r.ok) return <Tag color="success" style={{ margin: 0 }}>✅ {label}</Tag>;

  const hint = CHIP_HINT[kind];
  const content = (
    <div style={{ maxWidth: 320, fontSize: 12 }}>
      <Paragraph style={{ marginBottom: 8 }}>{hint.text}</Paragraph>
      {(r.error || r.detail) && (
        <details style={{ marginBottom: 8 }}>
          <summary style={{ cursor: 'pointer', color: 'rgba(0,0,0,0.45)' }}>错误详情</summary>
          <pre className="mono" style={{ marginTop: 4, fontSize: 11, whiteSpace: 'pre-wrap' }}>
            {(r.error || r.detail || '').slice(0, 400)}
          </pre>
        </details>
      )}
      {hint.linkUrl && (
        <Button
          size="small"
          type="link"
          style={{ paddingLeft: 0 }}
          onClick={(e) => {
            e.stopPropagation();
            BrowserOpenURL(hint.linkUrl!);
          }}
        >
          {hint.linkLabel} →
        </Button>
      )}
    </div>
  );

  return (
    <Popover content={content} title={`❌ ${label} 检查未通过`} trigger="click">
      <Tag color="error" style={{ margin: 0, cursor: 'pointer' }} onClick={(e) => e.stopPropagation()}>
        ❌ {label} <QuestionCircleOutlined style={{ fontSize: 10 }} />
      </Tag>
    </Popover>
  );
}

function RunStatus({ current }: { current: NonNullable<ReturnType<typeof useBuildStore.getState>['current']> }) {
  const dur = current.durationMs ?? Date.now() - current.startedAtMs;
  if (current.status === 'running')
    return <Tag color="processing" icon={<LoadingOutlined />}>运行中 · 已 {fmtDuration(dur)}</Tag>;
  if (current.status === 'success') return <Tag color="success">成功 · {fmtDuration(dur)}</Tag>;
  if (current.status === 'failed') return <Tag color="error">失败</Tag>;
  return null;
}
