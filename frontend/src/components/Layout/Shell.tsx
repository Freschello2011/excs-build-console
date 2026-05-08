// Shell —— 应用外壳：topbar + sidebar + main 区。映射 mockup `_shared.css`
// 的 .app-shell；色板/间距走 antd theme token，不再走 CSS variable。
import { useEffect, useMemo, useState } from 'react';
import { Layout, Menu, Tag, Badge } from 'antd';
import {
  HomeOutlined,
  ToolOutlined,
  CloudServerOutlined,
  KeyOutlined,
  HistoryOutlined,
} from '@ant-design/icons';
import { Link, useLocation, Outlet } from 'react-router-dom';
import { useCredStore } from '../../store/credStore';
import { api } from '../../api/bindings';

const { Header, Sider, Content } = Layout;

type NavItem = {
  key: string;
  path: string;
  icon: React.ReactNode;
  label: string;
  badge?: number;
};

export function Shell() {
  const loc = useLocation();
  const { items: creds, refresh } = useCredStore();
  const [version, setVersion] = useState('');

  useEffect(() => {
    void refresh();
    api.appVersion().then(setVersion).catch(() => setVersion(''));
  }, [refresh]);

  // sidebar badge 显示「待复审」凭证数（同 Dashboard 的 expiringSoon 算法：
  // 90 天内过期的活跃凭证）。无则不渲染。
  const expiringSoonCount = useMemo(() => {
    const ninetyDaysMs = 90 * 24 * 3600 * 1000;
    const now = Date.now();
    return creds.filter(
      (c) => c.expiresAtMs && c.expiresAtMs - now < ninetyDaysMs && c.expiresAtMs > now,
    ).length;
  }, [creds]);

  const NAV: NavItem[] = [
    { key: 'dashboard', path: '/', icon: <HomeOutlined />, label: 'Dashboard' },
    { key: 'build-local', path: '/build-local', icon: <ToolOutlined />, label: '本机构建' },
    { key: 'build-remote', path: '/build-remote', icon: <CloudServerOutlined />, label: '远程 Windows' },
    { key: 'credentials', path: '/credentials', icon: <KeyOutlined />, label: '凭证管理', badge: expiringSoonCount },
    { key: 'history', path: '/history', icon: <HistoryOutlined />, label: '构建历史' },
  ];

  const active =
    NAV.find((n) => (n.path === '/' ? loc.pathname === '/' : loc.pathname.startsWith(n.path)))?.key ?? 'dashboard';

  return (
    <Layout style={{ height: '100vh' }}>
      <Header
        className="app-drag"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          borderBottom: '1px solid #f0f0f0',
          paddingLeft: 80, // 让出 macOS traffic-light 区域
        }}
      >
        <div style={{ fontWeight: 600, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          🛠 ExCS Build Console
          <Tag color="default" style={{ marginLeft: 4 }}>
            {version ? `v${version}` : '…'}
          </Tag>
        </div>
        <div className="app-no-drag" style={{ marginLeft: 'auto', fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>
          本机：FRyan-MBP
        </div>
      </Header>
      <Layout>
        <Sider width={220} style={{ borderRight: '1px solid #f0f0f0' }}>
          <Menu
            mode="inline"
            selectedKeys={[active]}
            style={{ borderInlineEnd: 'none', paddingTop: 8 }}
            items={NAV.map((n) => ({
              key: n.key,
              icon: n.icon,
              label: (
                <Link to={n.path} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>{n.label}</span>
                  {n.badge ? <Badge count={n.badge} size="small" /> : null}
                </Link>
              ),
            }))}
          />
        </Sider>
        <Content style={{ overflowY: 'auto', padding: 24 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
