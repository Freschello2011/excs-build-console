// antd 5.x theme token —— 与 mockup _shared.css 对齐。
// 颜色一律从这里取；不在组件里硬编码 hex。
import type { ThemeConfig } from 'antd';

export const theme: ThemeConfig = {
  cssVar: true,
  token: {
    colorPrimary: '#1677ff',
    colorSuccess: '#52c41a',
    colorWarning: '#faad14',
    colorError: '#ff4d4f',
    colorTextBase: 'rgba(0, 0, 0, 0.88)',
    colorBgLayout: '#f5f5f5',
    borderRadius: 6,
    fontSize: 14,
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", "Microsoft YaHei", sans-serif',
  },
  components: {
    Layout: {
      headerBg: '#ffffff',
      siderBg: '#ffffff',
      headerHeight: 48,
      headerPadding: '0 16px',
    },
    Menu: {
      itemHeight: 40,
      itemSelectedBg: '#e6f4ff',
      itemSelectedColor: '#1677ff',
    },
    Card: {
      headerHeight: 40,
    },
  },
};
