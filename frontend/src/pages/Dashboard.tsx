// Dashboard 复刻 mockup/01-dashboard.html：
//   1. page header + 刷新按钮
//   2. 凭证轮换 banner（凭证里有 expiresAt < 90d 时显示）
//   3. 状态四件套（中控版本 / 展厅版本 / 上次构建 / 凭证状态）
//   4. 高频动作（一键跑常用 target）
//   5. 双列：最近构建表 + 当前产物表
import { useEffect, useMemo, useState } from 'react';
import {
  Card,
  Typography,
  Space,
  Button,
  Row,
  Col,
  Statistic,
  Alert,
  Table,
  Tag,
  Empty,
  message,
} from 'antd';
import { ReloadOutlined, AndroidOutlined, AppleOutlined, WindowsOutlined, CloudServerOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useSnapshotStore } from '../store/snapshotStore';
import { useBuildStore } from '../store/buildStore';
import { useCredStore } from '../store/credStore';
import { fmtBytes, fmtRelative } from '../api/format';
import { targetIcon } from '../api/targets';

const { Title, Paragraph, Text } = Typography;

export function DashboardPage() {
  const { snapshot, loading, error, refresh } = useSnapshotStore();
  const { history, loadHistory } = useBuildStore();
  const { items: creds, lastBackupAtMs, refresh: refreshCreds } = useCredStore();
  const navigate = useNavigate();

  useEffect(() => {
    void refresh();
    void loadHistory(10);
    void refreshCreds();
  }, [refresh, loadHistory, refreshCreds]);

  const expiringSoon = useMemo(() => {
    const ninetyDaysMs = 90 * 24 * 3600 * 1000;
    const now = Date.now();
    return creds.filter((c) => c.expiresAtMs && c.expiresAtMs - now < ninetyDaysMs && c.expiresAtMs > now);
  }, [creds]);

  const lastBuild = history[0];

  // 首次打开向导：creds & history 都空 + 用户尚未关闭过 → 显示三步引导卡。
  // 持久化用 localStorage（onboarding state 不需要后端 audit）。
  const [onboardingClosed, setOnboardingClosed] = useState<boolean>(
    () => localStorage.getItem('excs-bc-onboarding-closed') === '1',
  );
  const showOnboarding = !onboardingClosed && creds.length === 0 && history.length === 0;
  function closeOnboarding() {
    localStorage.setItem('excs-bc-onboarding-closed', '1');
    setOnboardingClosed(true);
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Dashboard
          </Title>
          <Paragraph type="secondary" style={{ margin: 0, fontSize: 13 }}>
            当前 ExCS 项目的版本号、构建产物、最近活动。
            {history.length > 0 ? ` 最近 ${history.length} 次构建。` : ''}
          </Paragraph>
        </div>
        <Button icon={<ReloadOutlined />} size="small" loading={loading} onClick={() => { void refresh(); void loadHistory(10); }}>
          刷新版本
        </Button>
      </div>

      {showOnboarding && (
        <Card
          size="small"
          style={{
            background: 'linear-gradient(135deg, #e6f4ff 0%, #f6ffed 100%)',
            borderColor: '#91caff',
          }}
          extra={
            <Button size="small" type="text" onClick={closeOnboarding}>
              我已了解，关闭
            </Button>
          }
          title={<span>👋 首次使用 · 三步上手</span>}
        >
          <Paragraph type="secondary" style={{ marginBottom: 12, fontSize: 13 }}>
            还没录任何签名密钥 / 跑过构建 — 跟着这三步走，10 分钟即可出第一个安装包。
          </Paragraph>
          <Row gutter={[12, 12]}>
            <Col xs={24} md={8}>
              <Card size="small" style={{ height: '100%' }}>
                <div style={{ fontSize: 12, color: '#1677ff', fontWeight: 600, marginBottom: 4 }}>① 录入签名密钥</div>
                <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>
                  Android keystore / Apple 证书等存进 macOS Keychain — 后续构建自动用。
                </Text>
                <Button size="small" type="primary" onClick={() => navigate('/credentials')}>
                  打开凭证管理 →
                </Button>
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card size="small" style={{ height: '100%' }}>
                <div style={{ fontSize: 12, color: '#fa8c16', fontWeight: 600, marginBottom: 4 }}>② 立即做加密备份</div>
                <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>
                  生成 .age 文件存外置 / 1Password — 换新机器一键找回所有密钥。
                </Text>
                <Button size="small" onClick={() => navigate('/credentials')}>
                  去备份 →
                </Button>
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card size="small" style={{ height: '100%' }}>
                <div style={{ fontSize: 12, color: '#52c41a', fontWeight: 600, marginBottom: 4 }}>③ 跑第一个构建</div>
                <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>
                  从下方「高频动作」选一个 target，确认 → 等几分钟 → 出包。
                </Text>
                <Button size="small" onClick={() => document.getElementById('quick-actions')?.scrollIntoView({ behavior: 'smooth' })}>
                  看高频动作 ↓
                </Button>
              </Card>
            </Col>
          </Row>
        </Card>
      )}

      {error && <Alert type="error" message={error} closable />}

      {expiringSoon.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message={`${expiringSoon.length} 项凭证待复审`}
          description={expiringSoon
            .map((c) => `${c.displayName} 将于 ${Math.floor((c.expiresAtMs! - Date.now()) / (24 * 3600 * 1000))} 天后过期`)
            .join('；')}
          action={
            <Button size="small" onClick={() => navigate('/credentials')}>
              去查看
            </Button>
          }
        />
      )}

      <Card
        title={<><span>📊 当前状态</span></>}
        extra={<Text type="secondary" style={{ fontSize: 12 }}>从 pubspec.yaml / *.csproj / 10-publish 实时读取</Text>}
        size="small"
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} md={6}>
            <Card
              size="small"
              style={{ background: '#fafafa', cursor: 'pointer' }}
              hoverable
              onClick={() => navigate('/build-local?preselect=control-macos')}
            >
              <Statistic
                title="中控 App"
                value={snapshot?.control?.raw ?? '—'}
                valueStyle={{ fontFamily: 'var(--f-mono)', fontSize: 18 }}
              />
              <Text type="secondary" style={{ fontSize: 11 }}>
                pubspec.yaml · {fmtRelative(snapshot?.control?.bumpedAtMs)}
              </Text>
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card
              size="small"
              style={{ background: '#fafafa', cursor: 'pointer' }}
              hoverable
              onClick={() => navigate('/build-local?preselect=exhibit-osx-arm64')}
            >
              <Statistic
                title="展厅 App"
                value={snapshot?.exhibit?.raw ?? '—'}
                valueStyle={{ fontFamily: 'var(--f-mono)', fontSize: 18 }}
              />
              <Text type="secondary" style={{ fontSize: 11 }}>
                csproj · {fmtRelative(snapshot?.exhibit?.bumpedAtMs)}
              </Text>
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card
              size="small"
              style={{ background: '#fafafa', cursor: 'pointer' }}
              hoverable
              onClick={() => lastBuild ? navigate(`/history?id=${lastBuild.id}`) : navigate('/history')}
            >
              <div style={{ fontSize: 11, color: 'rgba(0,0,0,0.45)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                上次构建
              </div>
              {lastBuild ? (
                <>
                  <div style={{ fontSize: 14, lineHeight: '1.5', color: lastBuild.status === 'success' ? '#52c41a' : '#ff4d4f', marginTop: 4 }}>
                    {lastBuild.status === 'success' ? '✅' : '❌'} {lastBuild.target}
                  </div>
                  <Text type="secondary" style={{ fontSize: 11 }}>
                    {fmtRelative(lastBuild.startedAtMs)} · {lastBuild.version}
                  </Text>
                </>
              ) : (
                <Text type="secondary" style={{ fontSize: 12 }}>—</Text>
              )}
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card
              size="small"
              style={{ background: '#fafafa', cursor: 'pointer' }}
              hoverable
              onClick={() => navigate('/credentials')}
            >
              <div style={{ fontSize: 11, color: 'rgba(0,0,0,0.45)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                凭证状态
              </div>
              <div
                style={{
                  fontSize: 14,
                  lineHeight: '1.5',
                  color: expiringSoon.length > 0 ? '#faad14' : '#52c41a',
                  marginTop: 4,
                }}
              >
                {expiringSoon.length > 0 ? `⚠ ${expiringSoon.length} 项待复审` : `✓ ${creds.length} 项已配置`}
              </div>
              <Text type="secondary" style={{ fontSize: 11 }}>
                {creds.length} 项 · {lastBackupAtMs > 0 ? `备份 ${fmtRelative(lastBackupAtMs)}` : '尚未备份'}
              </Text>
            </Card>
          </Col>
        </Row>
      </Card>

      <Card title="⚡ 高频动作" size="small" id="quick-actions">
        <Space wrap>
          <Button type="primary" icon={<AppleOutlined />} onClick={() => navigate('/build-local?preselect=control-macos&release=1')}>
            中控 macOS 发布版
          </Button>
          <Button type="primary" icon={<AppleOutlined />} onClick={() => navigate('/build-local?preselect=exhibit-osx-arm64&release=1')}>
            展厅 macOS 发布版
          </Button>
          <Button icon={<AndroidOutlined />} onClick={() => navigate('/build-local?preselect=control-android')}>
            中控 Android APK
          </Button>
          <Button icon={<AppleOutlined />} onClick={() => navigate('/build-local?preselect=control-ios')}>
            中控 iOS IPA
          </Button>
          <Button icon={<WindowsOutlined />} onClick={() => navigate('/build-remote?addHost=1&preselectTarget=exhibit-win-x64')}>
            展厅 Windows 远程
          </Button>
          <Button onClick={() => navigate('/build-local?preselect=exhibit-linux-x64')}>
            🐧 展厅 Linux x64
          </Button>
          <Button icon={<CloudServerOutlined />} onClick={() => navigate('/build-local?preselect=server')}>
            Go server
          </Button>
        </Space>
        <Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0, fontSize: 12 }}>
          点击 → 跳「本机构建」/「远程 Windows」预选好 target，再确认 → 跑。
        </Paragraph>
      </Card>

      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Card
            title="📜 最近构建"
            size="small"
            extra={
              <a onClick={() => navigate('/history')} style={{ fontSize: 12 }}>
                查看全部 →
              </a>
            }
          >
            {history.length === 0 ? (
              <Empty description="暂无构建记录" />
            ) : (
              <Table
                size="small"
                pagination={false}
                showHeader={false}
                rowKey="id"
                dataSource={history.slice(0, 5)}
                columns={[
                  {
                    title: '',
                    dataIndex: 'status',
                    width: 24,
                    render: (s: string) => (
                      <span
                        style={{
                          display: 'inline-block',
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: s === 'success' ? '#52c41a' : s === 'failed' ? '#ff4d4f' : '#1677ff',
                        }}
                      />
                    ),
                  },
                  {
                    title: '时间',
                    dataIndex: 'startedAtMs',
                    width: 80,
                    render: (ms: number) => <span className="mono" style={{ fontSize: 12 }}>{new Date(ms).toLocaleTimeString().slice(0, 5)}</span>,
                  },
                  { title: 'target', dataIndex: 'target', render: (t: string) => <span style={{ fontSize: 13 }}>{t}</span> },
                  {
                    title: 'version',
                    dataIndex: 'version',
                    render: (v: string) => <span className="mono" style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>{v}</span>,
                  },
                  {
                    title: '耗时',
                    dataIndex: 'durationMs',
                    width: 80,
                    render: (ms: number, row: any) =>
                      row.status === 'failed' ? (
                        <Tag color="error">失败</Tag>
                      ) : (
                        <span className="mono" style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>{Math.round(ms / 100) / 10}s</span>
                      ),
                  },
                ]}
              />
            )}
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card
            title="📦 当前产物 (10-publish/)"
            size="small"
            extra={
              snapshot?.artifacts ? (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {snapshot.artifacts.length} 项 · 共 {fmtBytes(snapshot.artifacts.reduce((s, a) => s + (a.Bytes ?? 0), 0))}
                </Text>
              ) : null
            }
          >
            {!snapshot?.artifacts || snapshot.artifacts.length === 0 ? (
              <Empty description="10-publish/ 暂无产物" />
            ) : (
              <Table
                size="small"
                pagination={false}
                showHeader={false}
                rowKey="RelPath"
                dataSource={snapshot.artifacts.slice(0, 6)}
                columns={[
                  { title: '', dataIndex: 'RelPath', width: 24, render: (p: string) => targetIconForPath(p) },
                  {
                    title: '路径',
                    dataIndex: 'RelPath',
                    render: (p: string) => <span className="mono" style={{ fontSize: 12 }}>{p}</span>,
                  },
                  {
                    title: '大小',
                    dataIndex: 'Bytes',
                    width: 80,
                    render: (b: number) => <span className="mono" style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>{fmtBytes(b)}</span>,
                  },
                  {
                    title: 'tag',
                    dataIndex: 'SignTag',
                    width: 80,
                    render: (t: string) => (t ? <Tag color={t === 'signed' || t === 'staple' ? 'success' : 'default'}>{t}</Tag> : null),
                  },
                ]}
              />
            )}
          </Card>
        </Col>
      </Row>

      {snapshot?.errors && snapshot.errors.length > 0 && (
        <Alert
          type="warning"
          message="软失败"
          description={snapshot.errors.join('；')}
          showIcon
          closable
        />
      )}
    </Space>
  );
}

function targetIconForPath(p: string): string {
  if (p.includes('05-Android')) return '🤖';
  if (p.includes('06-iOS')) return '📱';
  if (p.includes('03-Windows')) return '🪟';
  if (p.includes('04-Linux')) return '🐧';
  if (p.includes('02-macOS')) return '🍎';
  return targetIcon(p);
}

// 给 antd Card extra 用的 message 句柄占位（可在后续 toast 用）
void message; // 防 unused
