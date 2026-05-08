// Credentials 复刻 mockup/04-credentials.html：
//   1. 顶部轮换 banner（凭证 expiresAt < 90 d 时显示）
//   2. age 加密备份卡（输 passphrase + dest path）
//   3. 凭证列表表（按子类型渲染 fingerprint）
//   4. 危险区：导出明文（双因素）/ 删除
//
// 「+ 添加凭证」走手填 form modal（按 type 动态渲染子类型字段）；
// 「认领向导」自动扫描 ~/.ssh/config / 09-deploy/secrets/ 等的 modal v0.2 计划，
// 后端 Cred.Scan 目前 return []。
import { useEffect, useMemo, useState } from 'react';
import {
  Card,
  Typography,
  Space,
  Button,
  Table,
  Tag,
  Modal,
  Input,
  Form,
  Select,
  Switch,
  Alert,
  message,
  Empty,
  Popconfirm,
} from 'antd';
import { BrowserOpenURL } from '../../wailsjs/runtime/runtime';
import {
  ExportOutlined,
  CloudUploadOutlined,
  CloudDownloadOutlined,
  DeleteOutlined,
  EyeOutlined,
  PlusOutlined,
  FileMarkdownOutlined,
} from '@ant-design/icons';
import { useCredStore } from '../store/credStore';
import { api, parseErr, type Credential, type ClaimItem } from '../api/bindings';
import { fmtRelative } from '../api/format';

const { Title, Paragraph, Text } = Typography;

export function CredentialsPage() {
  const { items, loading, error, lastBackupAtMs, refresh, remove, backup, restore, exportPlain } = useCredStore();
  const [backupOpen, setBackupOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState<Credential | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [backupForm] = Form.useForm();
  const [restoreForm] = Form.useForm();
  const [exportForm] = Form.useForm();
  const [addForm] = Form.useForm();
  const addType = Form.useWatch('type', addForm) as ClaimItem['type'] | undefined;

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const expiringSoon = useMemo(() => {
    const ninetyDaysMs = 90 * 24 * 3600 * 1000;
    const now = Date.now();
    return items.filter((c) => c.expiresAtMs && c.expiresAtMs - now < ninetyDaysMs && c.expiresAtMs > now);
  }, [items]);

  async function onBackup() {
    try {
      const v = await backupForm.validateFields();
      await backup(v.passphrase, v.keyword, v.destPath);
      Modal.success({
        title: '✅ 加密备份完成',
        width: 520,
        content: (
          <div>
            <Paragraph style={{ marginBottom: 8 }}>
              文件已写入：<code>{v.destPath}</code>
            </Paragraph>
            <Alert
              type="warning"
              showIcon
              message="这是新机器恢复的唯一钥匙"
              description="建议立刻把 .age 文件复制到 1Password / 加密 U 盘 / iCloud Drive。和主密码分开保管。"
            />
          </div>
        ),
      });
      setBackupOpen(false);
      backupForm.resetFields();
    } catch (e: any) {
      if (e?.errorFields) return;
      message.error(parseErr(e).message);
    }
  }

  async function onRestore() {
    try {
      const v = await restoreForm.validateFields();
      await restore(v.passphrase, v.srcPath);
      Modal.success({
        title: '✅ 恢复完成',
        content: '所有凭证已写回 macOS Keychain。回到列表查看。',
      });
      setRestoreOpen(false);
      restoreForm.resetFields();
    } catch (e: any) {
      if (e?.errorFields) return;
      message.error(parseErr(e).message);
    }
  }

  async function onExport() {
    if (!exportOpen) return;
    try {
      const v = await exportForm.validateFields();
      await exportPlain(exportOpen.id, v.keyword, v.destPath);
      Modal.warning({
        title: '⚠️ 已导出明文密钥',
        width: 520,
        content: (
          <div>
            <Paragraph style={{ marginBottom: 8 }}>
              文件：<code>{v.destPath}</code>
            </Paragraph>
            <Alert
              type="error"
              showIcon
              message="这是明文密钥 — 完成迁移后立即删除"
              description="不要留在邮件 / 微信 / 网盘。建议 7 天内手动删除文件。"
            />
          </div>
        ),
      });
      setExportOpen(null);
      exportForm.resetFields();
    } catch (e: any) {
      if (e?.errorFields) return;
      message.error(parseErr(e).message);
    }
  }

  async function onAdd() {
    try {
      const v = await addForm.validateFields();
      const item = formToClaimItem(v);
      await api.cred.claim([item]);
      message.success(`凭证 ${item.id} 已添加`);
      setAddOpen(false);
      addForm.resetFields();
      await refresh();
    } catch (e: any) {
      if (e?.errorFields) return;
      message.error(parseErr(e).message);
    }
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            凭证管理
          </Title>
          <Paragraph type="secondary" style={{ margin: 0, fontSize: 13 }}>
            所有签名密钥统一存放于 macOS Keychain；可一键加密备份，新机器用同一密码恢复。
          </Paragraph>
        </div>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setAddOpen(true)}>
            添加凭证
          </Button>
          {/* 认领向导（自动扫 ~/.ssh/config / 09-deploy/secrets/）v0.2 落地，先隐藏入口 */}
        </Space>
      </div>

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
            <Button size="small" type="primary" onClick={() => setBackupOpen(true)}>
              立即备份
            </Button>
          }
        />
      )}

      <Card
        title="🔒 加密备份（age）"
        size="small"
        extra={
          <Text type="secondary" style={{ fontSize: 12 }}>
            {lastBackupAtMs > 0 ? `最近备份：${fmtRelative(lastBackupAtMs)}` : '尚未备份过'}
          </Text>
        }
        style={{ background: 'linear-gradient(135deg, #f6ffed 0%, #f0f9ff 100%)', borderColor: '#b7eb8f' }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <Text>
              用主密码加密所有凭证 → 输出 <code>.age</code> 文件，存外置 / 1Password / iCloud。
            </Text>
            <Text type="secondary" style={{ display: 'block', marginTop: 4 }}>
              <strong>默认目标路径不能在仓库内。</strong>
            </Text>
            <Alert
              type="info"
              showIcon
              message="deepBackup：含 Keychain 密钥本体（v0.1.3+）"
              description="加密文件 = 真灾备：重装 macOS / 换机器后用同一密码 Restore 可完整恢复。导出与明文导出同等高危 → 走 Touch ID + 输入 BACKUP 双因素。"
              style={{ marginTop: 8 }}
            />
          </div>
          <Space direction="vertical">
            <Button type="primary" icon={<CloudUploadOutlined />} onClick={() => setBackupOpen(true)}>
              立即备份
            </Button>
          </Space>
        </div>
      </Card>

      <Card
        title="🔓 从加密备份恢复"
        size="small"
        extra={
          <Text type="secondary" style={{ fontSize: 12 }}>
            新机器 / 重装 macOS 后用此功能找回所有密钥
          </Text>
        }
        style={{ background: 'linear-gradient(135deg, #fff7e6 0%, #fffbe6 100%)', borderColor: '#ffd591' }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <Text>
              选择之前导出的 <code>.age</code> 文件 + 输入主密码，凭证一次性写回 Keychain。
            </Text>
            <Text type="secondary" style={{ display: 'block', marginTop: 4 }}>
              恢复不会覆盖现有同 ID 凭证（冲突会提示）。
            </Text>
          </div>
          <Space direction="vertical">
            <Button icon={<CloudDownloadOutlined />} onClick={() => setRestoreOpen(true)}>
              选择 .age 文件并恢复
            </Button>
          </Space>
        </div>
      </Card>

      <Card
        title={`🔑 凭证条目（${items.length}）`}
        size="small"
        loading={loading}
        extra={
          <Text type="secondary" style={{ fontSize: 12 }}>
            索引文件 <code>01-docs/05-ops/credentials-index.md</code> 已 git 跟踪
          </Text>
        }
      >
        {items.length === 0 ? (
          <Empty
            description={<>暂无凭证。点 <strong>「添加凭证」</strong> 录入第一条。</>}
          >
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setAddOpen(true)}>
              添加凭证
            </Button>
          </Empty>
        ) : (
          <Table
            size="small"
            rowKey="id"
            pagination={false}
            dataSource={items}
            columns={[
              {
                title: '',
                dataIndex: 'type',
                width: 32,
                render: (t: string) => <span style={{ fontSize: 18 }}>{credIcon(t)}</span>,
              },
              {
                title: '名称',
                dataIndex: 'displayName',
                render: (_, r) => (
                  <Space direction="vertical" size={0}>
                    <span style={{ fontWeight: 500 }}>{r.displayName || r.id}</span>
                    <Text type="secondary" className="mono" style={{ fontSize: 11 }}>
                      {credSubtitle(r)}
                    </Text>
                  </Space>
                ),
              },
              {
                title: '类型',
                dataIndex: 'type',
                width: 140,
                render: (t: string) => <Tag>{credTypeDisplay(t)}</Tag>,
              },
              {
                title: '校验值 / 元数据',
                dataIndex: 'fingerprint',
                render: (_, r) => (
                  <Text className="mono" style={{ fontSize: 12 }}>
                    {r.fingerprint || credKeySummary(r)}
                  </Text>
                ),
              },
              {
                title: '最后轮换',
                dataIndex: 'lastRotatedAtMs',
                width: 100,
                render: (ms: number) => <Text style={{ fontSize: 12 }}>{fmtRelative(ms)}</Text>,
              },
              {
                title: '状态',
                width: 110,
                render: (_, r) => credStatusTag(r),
              },
              {
                title: '',
                width: 160,
                render: (_, r) => (
                  <Space size={4}>
                    <Button size="small" icon={<EyeOutlined />} onClick={() => Modal.info({
                      title: r.displayName,
                      content: <pre className="mono" style={{ fontSize: 12 }}>{JSON.stringify(r, null, 2)}</pre>,
                      width: 600,
                    })} />
                    <Button
                      size="small"
                      icon={<ExportOutlined />}
                      danger
                      title="导出明文（双因素）"
                      onClick={() => setExportOpen(r)}
                    />
                    <Popconfirm title={`删除 ${r.displayName}？同时清理 Keychain。`} onConfirm={() => remove(r.id)}>
                      <Button size="small" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                  </Space>
                ),
              },
            ]}
          />
        )}
      </Card>

      <Card
        title={<span style={{ color: '#ff4d4f' }}>⚠️ 危险操作</span>}
        size="small"
        style={{ background: '#fff2f0', borderColor: '#ffccc7' }}
      >
        <Space wrap>
          <Button
            icon={<FileMarkdownOutlined />}
            onClick={async () => {
              try {
                await api.cred.exportIndex();
                message.success('已写入 01-docs/05-ops/credentials-index.md（git 跟踪）');
              } catch (e: any) {
                message.error(parseErr(e).message);
              }
            }}
          >
            导出索引 (credentials-index.md)
          </Button>
          <Popconfirm
            title="清空全部凭证？"
            description="同时删除所有 Keychain 条目；操作落 audit log，不可恢复。"
            okText="确认清空"
            okButtonProps={{ danger: true }}
            cancelText="取消"
            onConfirm={async () => {
              try {
                for (const c of items) {
                  await remove(c.id);
                }
                message.success(`已清空 ${items.length} 项凭证`);
              } catch (e: any) {
                message.error(parseErr(e).message);
              }
            }}
          >
            <Button danger icon={<DeleteOutlined />}>清空全部凭证</Button>
          </Popconfirm>
        </Space>
        <Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0, fontSize: 12 }}>
          单条凭证的「明文导出（双因素）」按钮在列表行内 ⬇ icon。所有危险动作落 audit log。
        </Paragraph>
      </Card>

      {/* 添加凭证 modal —— 按 type 动态渲染子类型字段 */}
      <Modal
        title="添加凭证"
        open={addOpen}
        onOk={onAdd}
        onCancel={() => setAddOpen(false)}
        okText="保存（密钥进 Keychain）"
        cancelText="取消"
        width={640}
        destroyOnClose
      >
        <Alert
          type="info"
          showIcon
          message="密钥本体存 macOS Keychain；元数据 + 索引存 ~/Library/Application Support/ + 仓内 credentials-index.md"
          style={{ marginBottom: 16 }}
        />
        <Form
          form={addForm}
          layout="vertical"
          preserve={false}
          onValuesChange={(changed, all) => {
            // 显示名变 → 若 ID 字段尚未被用户手动改过，自动 slugify 同步
            if ('displayName' in changed) {
              const idTouched = addForm.isFieldTouched('id');
              if (!idTouched) {
                addForm.setFieldValue('id', slugify(all.displayName ?? ''));
              }
            }
          }}
        >
          <Form.Item label="类型" name="type" rules={[{ required: true }]} initialValue="ssh_host">
            <Select
              options={CRED_TYPE_OPTIONS}
              onChange={() => addForm.resetFields(['storePass', 'keyPass'])}
            />
          </Form.Item>
          <Form.Item label="显示名" name="displayName" rules={[{ required: true, message: '显示名必填' }]} extra="ID 会从显示名自动生成（可在「进阶」里覆盖）">
            <Input placeholder="ExCS Android Keystore (-3A)" />
          </Form.Item>
          <details style={{ marginBottom: 16 }}>
            <summary style={{ cursor: 'pointer', fontSize: 12, color: 'rgba(0,0,0,0.45)', marginBottom: 8 }}>
              进阶：自定义 ID（一般无需打开）
            </summary>
            <Form.Item
              label="ID（短标识，唯一）"
              name="id"
              rules={[
                { required: true, message: 'ID 必填' },
                { pattern: /^[a-z0-9-]+$/, message: '只允许小写字母 / 数字 / 短横' },
              ]}
            >
              <Input placeholder="excs-3a / dev-id-cert / fryan-sei14" className="mono" />
            </Form.Item>
          </details>

          {addType === 'android_keystore' && (
            <>
              <Form.Item label="Keystore 路径" name="storePath" rules={[{ required: true }]}>
                <Input className="mono" placeholder="09-deploy/secrets/excs-3a.jks" />
              </Form.Item>
              <Form.Item label="Alias" name="alias" rules={[{ required: true }]}>
                <Input className="mono" placeholder="excs" />
              </Form.Item>
              <Form.Item
                label="备案 MD5（期望值）"
                name="expectedMD5"
                rules={[
                  { required: true },
                  { pattern: /^[0-9a-fA-F]{32}$/, message: '32 位 hex' },
                ]}
                extra={<HelpExtra text="命令行运行 keytool -list -v -keystore xxx.jks，从输出里复制 MD5 行（去掉冒号）；必须与备案登记一致，否则后端拒绝。" />}
              >
                <Input className="mono" placeholder="734b998fd0d4e94969c6a807e8a20a13" />
              </Form.Item>
              <Form.Item
                label="实际 MD5（可选 · 留空跳校验）"
                name="actualMD5"
                rules={[{ pattern: /^[0-9a-fA-F]{32}$|^$/, message: '32 位 hex 或空' }]}
              >
                <Input className="mono" />
              </Form.Item>
              <Form.Item label="备案号" name="beianRecord">
                <Input placeholder="京ICP备2024050364号-3A" />
              </Form.Item>
              <Form.Item label="store-pass（写 Keychain）" name="storePass">
                <Input.Password autoComplete="new-password" />
              </Form.Item>
              <Form.Item label="key-pass（写 Keychain）" name="keyPass">
                <Input.Password autoComplete="new-password" />
              </Form.Item>
            </>
          )}

          {addType === 'apple_cert' && (
            <>
              <Form.Item
                label="Identity（codesign 用）"
                name="identity"
                rules={[{ required: true }]}
                extra={<HelpExtra text="macOS Keychain 双击证书 → 副标题里那串完整字符串；含括号里的 Team ID。" />}
              >
                <Input className="mono" placeholder="Developer ID Application: CE QIN (93KNEH3H7B)" />
              </Form.Item>
              <Form.Item
                label="Team ID"
                name="teamID"
                rules={[{ required: true }]}
                extra={<HelpExtra text="Apple Developer 后台 → Membership 页右上角；或 Identity 字符串括号里的 10 位字符。" linkLabel="打开 Apple Developer" linkUrl="https://developer.apple.com/account" />}
              >
                <Input className="mono" placeholder="93KNEH3H7B" />
              </Form.Item>
              <Form.Item
                label="SHA1（公开指纹）"
                name="sha1"
                extra={<HelpExtra text="macOS Keychain → 我的证书 → 双击证书 → 详细信息 → 指纹 SHA-1。" />}
              >
                <Input className="mono" placeholder="5F2E...A3B7" />
              </Form.Item>
            </>
          )}

          {addType === 'notary_profile' && (
            <Form.Item label="Profile name（已存于 macOS Keychain）" name="profileName" rules={[{ required: true }]}>
              <Input className="mono" placeholder="excs-notary" />
            </Form.Item>
          )}

          {addType === 'asc_api_key' && (
            <>
              <Form.Item
                label="Key ID"
                name="keyID"
                rules={[{ required: true }]}
                extra={<HelpExtra text="App Store Connect → Users and Access → Integrations → Team Keys，列表里那个 10 位 ID。" linkLabel="打开 App Store Connect Keys" linkUrl="https://appstoreconnect.apple.com/access/integrations/api" />}
              >
                <Input className="mono" placeholder="MYJG92V65S" />
              </Form.Item>
              <Form.Item
                label="Issuer ID"
                name="issuerID"
                rules={[{ required: true }]}
                extra={<HelpExtra text="同上 Keys 页头部，'Issuer ID' 标签下那串 UUID（所有 Key 共用一个）。" linkLabel="打开 App Store Connect Keys" linkUrl="https://appstoreconnect.apple.com/access/integrations/api" />}
              >
                <Input className="mono" placeholder="69a6de8f-..." />
              </Form.Item>
              <Form.Item
                label=".p8 路径"
                name="p8Path"
                rules={[{ required: true }]}
                extra={<HelpExtra text="Keys 页生成 Key 时只能下载一次，文件名形如 AuthKey_<KeyID>.p8；建议放 ~/.appstoreconnect/private_keys/。" />}
              >
                <Input className="mono" placeholder="~/.appstoreconnect/private_keys/AuthKey_MYJG92V65S.p8" />
              </Form.Item>
            </>
          )}

          {addType === 'ios_profile' && (
            <>
              <Form.Item label="Bundle ID" name="bundleID" rules={[{ required: true }]}>
                <Input className="mono" placeholder="com.crossovercg.excs" />
              </Form.Item>
              <Form.Item label="Team ID" name="teamID" rules={[{ required: true }]}>
                <Input className="mono" placeholder="93KNEH3H7B" />
              </Form.Item>
              <Form.Item
                label="Provisioning Profile UUID"
                name="profileUUID"
                rules={[{ required: true }]}
                extra={<HelpExtra text="Apple Developer Portal → Profiles → 详情页 'UUID' 字段；或 .mobileprovision 文件里 UUID 字段。" linkLabel="打开 Profiles 页" linkUrl="https://developer.apple.com/account/resources/profiles/list" />}
              >
                <Input className="mono" placeholder="a8b9...e2f1" />
              </Form.Item>
            </>
          )}

          {addType === 'ssh_host' && (
            <>
              <Form.Item label="Host 地址" name="hostAddress" rules={[{ required: true }]}>
                <Input className="mono" placeholder="192.168.50.155:22" />
              </Form.Item>
              <Form.Item label="User" name="user" rules={[{ required: true }]}>
                <Input className="mono" placeholder="ryanq" />
              </Form.Item>
              <Form.Item label="走 ssh-agent" name="useAgent" valuePropName="checked" initialValue>
                <Switch />
              </Form.Item>
              <Form.Item
                label="或显式 key 路径（不走 agent 时填）"
                name="keyPath"
                extra="留空 → 强制 useAgent 必须勾选"
              >
                <Input className="mono" placeholder="~/.ssh/id_ed25519" />
              </Form.Item>
              <Form.Item label="公钥指纹（公开，仅记录）" name="sha256">
                <Input className="mono" placeholder="SHA256:nx7Q...P3kF" />
              </Form.Item>
            </>
          )}

          {addType === 'channel_account' && (
            <>
              <Form.Item label="渠道" name="channel" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'xiaomi', label: '小米' },
                    { value: 'huawei', label: '华为' },
                    { value: 'harmony', label: '鸿蒙' },
                    { value: 'oppo', label: 'OPPO' },
                    { value: 'vivo', label: 'vivo' },
                  ]}
                />
              </Form.Item>
              <Form.Item label="账号" name="account" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item label="备注" name="note">
                <Input.TextArea rows={2} />
              </Form.Item>
              <Form.Item label="证书 SHA-256" name="certSha256">
                <Input className="mono" />
              </Form.Item>
            </>
          )}
        </Form>
      </Modal>

      {/* age 备份 modal —— deepBackup 双因素：keyword=BACKUP + Touch ID */}
      <Modal
        title="加密备份（age · deepBackup）"
        open={backupOpen}
        onOk={onBackup}
        onCancel={() => setBackupOpen(false)}
        okText="加密导出"
        okButtonProps={{ danger: true }}
        cancelText="取消"
      >
        <Alert
          type="warning"
          showIcon
          message="高危操作 · 含密钥本体"
          description="此操作把 Keychain 全部凭证（含 store_pass / .p8 等明文）打包入 age 加密文件。OS 会弹 Touch ID prompt，必须通过。"
          style={{ marginBottom: 16 }}
        />
        <Form form={backupForm} layout="vertical">
          <Form.Item
            label="主密码"
            name="passphrase"
            rules={[{ required: true, min: 8, message: '至少 8 字符' }]}
            extra="age 用 scrypt KDF；下次 Restore 用同一密码（务必妥善保管，丢了无法解密）"
          >
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Form.Item
            label="输入 BACKUP 确认这是高危操作"
            name="keyword"
            rules={[{ required: true, validator: (_, v) => (v === 'BACKUP' ? Promise.resolve() : Promise.reject(new Error('请输入 BACKUP（区分大小写）'))) }]}
          >
            <Input autoComplete="off" placeholder="BACKUP" />
          </Form.Item>
          <Form.Item
            label="目标路径"
            name="destPath"
            rules={[{ required: true }]}
            initialValue={`${homeGuess()}/Documents/excs-creds-backup-${todayYmd()}.age`}
            extra="不能在 ExCS 仓库内（守卫拒绝）"
          >
            <Input className="mono" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 从 .age 文件恢复 modal */}
      <Modal
        title="从加密备份恢复"
        open={restoreOpen}
        onOk={onRestore}
        onCancel={() => setRestoreOpen(false)}
        okText="解密并恢复"
        cancelText="取消"
      >
        <Alert
          type="info"
          showIcon
          message="把之前导出的 .age 文件解密后写回 macOS Keychain"
          description="过程会弹 Touch ID 一次确认。已存在的同 ID 凭证不会被覆盖。"
          style={{ marginBottom: 16 }}
        />
        <Form form={restoreForm} layout="vertical">
          <Form.Item
            label="主密码"
            name="passphrase"
            rules={[{ required: true, message: '主密码必填' }]}
            extra="必须与导出时使用的密码一致；密码错误无法解密"
          >
            <Input.Password autoComplete="current-password" />
          </Form.Item>
          <Form.Item
            label=".age 备份文件路径"
            name="srcPath"
            rules={[{ required: true, message: '请填写备份文件路径' }]}
            extra="例：~/Documents/excs-creds-backup-20260505.age"
          >
            <Input className="mono" placeholder={`${homeGuess()}/Documents/excs-creds-backup-YYYYMMDD.age`} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 高危 export modal */}
      <Modal
        title={`⚠ 导出明文：${exportOpen?.displayName ?? ''}`}
        open={!!exportOpen}
        onOk={onExport}
        onCancel={() => setExportOpen(null)}
        okText="确认导出"
        okButtonProps={{ danger: true }}
        cancelText="取消"
      >
        <Alert
          type="warning"
          showIcon
          message="高危操作"
          description="此操作会把凭证密钥本体以明文 JSON 写到磁盘。OS 会弹 Touch ID prompt，必须通过。建议 7 天内安全删除。"
          style={{ marginBottom: 16 }}
        />
        <Form form={exportForm} layout="vertical">
          <Form.Item
            label="输入 EXPORT 确认这是高危操作"
            name="keyword"
            rules={[{ required: true, validator: (_, v) => (v === 'EXPORT' ? Promise.resolve() : Promise.reject(new Error('请输入 EXPORT（区分大小写）'))) }]}
          >
            <Input autoComplete="off" placeholder="EXPORT" />
          </Form.Item>
          <Form.Item
            label="目标路径"
            name="destPath"
            rules={[{ required: true }]}
            initialValue={`${homeGuess()}/Documents/excs-export-${exportOpen?.id ?? ''}-${todayYmd()}.json`}
            extra="不能在 ExCS 仓库内"
          >
            <Input className="mono" />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
}

// ---- Add Credential modal helpers ---------------------------------------

const CRED_TYPE_OPTIONS = [
  { value: 'android_keystore', label: '🔐 Android keystore（强 MD5 校验）' },
  { value: 'apple_cert',       label: '🍎 Apple 证书（Developer ID）' },
  { value: 'notary_profile',   label: '📝 公证 profile（已存 Keychain 引用）' },
  { value: 'asc_api_key',      label: '🔑 App Store Connect API Key' },
  { value: 'ios_profile',      label: '📱 iOS distribution profile' },
  { value: 'ssh_host',         label: '🖥 SSH 主机（远程 Win 用）' },
  { value: 'channel_account',  label: '🏪 渠道账号（小米/华为/鸿蒙）' },
];

// formToClaimItem —— 把 Form 里的 flat 字段拆装成后端 ClaimItem。
// 关键：android keystore 的 storePass / keyPass 进 secrets map（落 Keychain），
// 元数据字段直接进 ClaimItem 顶层。
function formToClaimItem(v: any): ClaimItem {
  const base: ClaimItem = {
    type: v.type,
    id: v.id,
    displayName: v.displayName,
  };
  switch (v.type as ClaimItem['type']) {
    case 'android_keystore': {
      const secrets: Record<string, string> = {};
      if (v.storePass) secrets.store_pass = v.storePass;
      if (v.keyPass) secrets.key_pass = v.keyPass;
      return {
        ...base,
        storePath: v.storePath,
        alias: v.alias,
        expectedMD5: v.expectedMD5,
        actualMD5: v.actualMD5,
        beianRecord: v.beianRecord,
        secrets: Object.keys(secrets).length > 0 ? secrets : undefined,
      };
    }
    case 'apple_cert':
      return { ...base, identity: v.identity, teamID: v.teamID, sha1: v.sha1 };
    case 'notary_profile':
      return { ...base, profileName: v.profileName };
    case 'asc_api_key':
      return { ...base, keyID: v.keyID, issuerID: v.issuerID, p8Path: v.p8Path };
    case 'ios_profile':
      return { ...base, bundleID: v.bundleID, teamID: v.teamID, profileUUID: v.profileUUID };
    case 'ssh_host':
      return {
        ...base,
        hostAddress: v.hostAddress,
        user: v.user,
        keyPath: v.keyPath,
        useAgent: !!v.useAgent,
        sha256: v.sha256,
      };
    case 'channel_account':
      return { ...base, channel: v.channel, account: v.account, note: v.note, certSha256: v.certSha256 };
  }
  return base;
}

function credIcon(t: string): string {
  switch (t) {
    case 'android_keystore': return '🔐';
    case 'apple_cert': return '🍎';
    case 'notary_profile': return '📝';
    case 'asc_api_key': return '🔑';
    case 'ios_profile': return '📱';
    case 'ssh_host': return '🖥';
    case 'channel_account': return '🏪';
  }
  return '🔒';
}

function credTypeDisplay(t: string): string {
  switch (t) {
    case 'android_keystore': return 'Android 签名';
    case 'apple_cert':       return 'Apple 证书';
    case 'notary_profile':   return '公证档案';
    case 'asc_api_key':      return 'App Store 上传 Key';
    case 'ios_profile':      return 'iOS 描述档案';
    case 'ssh_host':         return 'SSH 主机';
    case 'channel_account':  return '渠道账号';
  }
  return t;
}

function credSubtitle(c: Credential): string {
  if (c.beianRecord) return c.beianRecord;
  if (c.identity) return `team ${c.teamID}`;
  if (c.bundleID) return c.bundleID;
  if (c.hostAddress) return `${c.user}@${c.hostAddress}`;
  if (c.profileName) return '引用 macOS Keychain';
  if (c.p8Path) return c.p8Path;
  if (c.channel) return `${c.channel} · ${c.account}`;
  return c.keychainService;
}

function credKeySummary(c: Credential): string {
  return c.fingerprint || c.keychainService;
}

function credStatusTag(c: Credential) {
  const now = Date.now();
  if (c.expiresAtMs && c.expiresAtMs < now) return <Tag color="error">已过期</Tag>;
  if (c.expiresAtMs) {
    const days = Math.floor((c.expiresAtMs - now) / (24 * 3600 * 1000));
    if (days < 90) return <Tag color="warning">{days} 天后过期</Tag>;
  }
  return <Tag color="success">活跃</Tag>;
}

// HelpExtra —— Form.Item 的 extra 区域，给受众"哪里能查到这个值"的指引。
function HelpExtra({ text, linkLabel, linkUrl }: { text: string; linkLabel?: string; linkUrl?: string }) {
  return (
    <span style={{ fontSize: 12 }}>
      {text}
      {linkUrl && (
        <Button
          type="link"
          size="small"
          style={{ paddingLeft: 4, paddingRight: 0, height: 'auto' }}
          onClick={() => BrowserOpenURL(linkUrl)}
        >
          {linkLabel ?? '打开 →'}
        </Button>
      )}
    </span>
  );
}

// slugify —— "ExCS Android (-3A)" → "excs-android-3a"。
// 中文字符无法 ascii 化，落空时返回空，让用户在「进阶」自填。
function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

function homeGuess(): string {
  // wails webview 没有 process.env.HOME；mockup 显示用，启动期 boot 会传入 dataDir
  // 这里给一个友好默认；用户编辑生效
  return '~';
}

function todayYmd(): string {
  const d = new Date();
  return `${d.getFullYear()}${(d.getMonth() + 1).toString().padStart(2, '0')}${d.getDate().toString().padStart(2, '0')}`;
}
