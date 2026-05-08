# ExCS Build Console — UI 镜像

> 这是 ExCS（Exhibition Control System）内部编译工具 **Build Console** 的 UI 源码镜像，
> 单向同步自主仓 `12-tools/build-console/`，**只用于 Claude Design 的 UI/UX 改造**。
> 后端 Go / Wails 桥接 / 构建脚本 / 凭证逻辑 不在此仓。

## 是什么

一台 macOS 桌面 GUI（Wails = Go + 嵌入 WebView 的 React 前端），把以下四块工作收到一面板：

1. **本机构建** —— 中控 / 展厅 / Server / Build Console 自身的多端打包（macOS / iOS / Android / Windows / Linux / Server）
2. **远程 Windows 构建** —— SSH 远程触发公司内网那台 Win 机的展厅 App 编译
3. **凭证管理** —— Apple Developer ID、Notary profile、SSH key、签名证书的过期监控 / 备份恢复
4. **构建历史** —— 所有产物的时间线、日志、产物大小

研发自用工具（单用户），**不进商店，不公开发行**。

## 技术栈

- **UI**：React 18 + TypeScript + Vite
- **组件库**：Ant Design 5.x（核心要求：保留 antd 体系，不能引入 MUI / Chakra / Tailwind 重写）
- **图标**：`@ant-design/icons`
- **路由**：react-router-dom 6
- **状态**：zustand
- **终端**：xterm.js（构建日志实时流）
- **桥接**：Wails 自动生成的 `wailsjs/go/...` 调用 Go 后端（此仓未含，调用接口在 `frontend/src/api/bindings.ts`）

## 目录

```
frontend/
  src/
    App.tsx                 # 路由根
    main.tsx                # antd ConfigProvider + zh-CN locale
    theme/index.ts          # antd 主题 token（cssVar 模式）
    style.css               # 全局样式（少量，只补 antd 没覆盖的）
    components/
      Layout/Shell.tsx      # 应用外壳（topbar + sidebar + main）
      Terminal/Terminal.tsx # xterm.js 包装
    pages/
      Dashboard.tsx         # 首页 — 概览 / 快速动作 / 待办
      BuildLocal.tsx        # 本机构建 — 目标卡 + 终端
      BuildRemote.tsx       # 远程 Win — 主机选择 + 配置 + 终端
      Credentials.tsx       # 凭证管理 — 列表 + 详情抽屉 + 备份/恢复
      History.tsx           # 构建历史 — 时间线 + 筛选 + 详情
    store/                  # zustand stores
    api/bindings.ts         # 调用 Wails 后端的薄封装

mockup/                     # 设计阶段的纯 HTML/CSS 静态稿，可直接浏览器打开
  01-dashboard.html
  02-build-local.html
  03-build-remote-windows.html
  04-credentials.html
  05-history.html
  _shared.css
  index.html                # 索引页
```

## 当前 UI 现状（要改造的对象）

- 颜色用 antd 默认色板（`colorPrimary: #1677ff`），偏「干净但平淡」
- 字体：`-apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", "Microsoft YaHei", sans-serif`，`fontSize: 14`
- 布局严格按 antd `Layout`：顶栏 48px / 侧栏 220px / 内容区 padding 24
- 没用任何视觉资产（logo / 插画 / 渐变 / 阴影深度），全是 antd 原生组件
- 整体「能用但工程师感」很重，缺乏顶级桌面工具该有的精致和质感

## 使用约束（提给 Claude Design 看）

- ✅ 可改：颜色 token（含 dark / light）、字体栈、字号 scale、圆角、间距、阴影、组件级 token、加新视觉资产、改 `style.css`
- ✅ 可改：mockup HTML（独立稿，先在 mockup 里出方向，确认后再回 React）
- ⚠️  谨慎改：组件结构（antd 组件可换更精致的 antd Pro / 自封装，但不能引第三方设计系统）
- ❌ 不能改：业务字段、调用 Wails 桥接的方式、路由、zustand store 形状

## 单源同步

主仓推到此镜像的命令（用户在主仓 macOS 上手动跑）：

```bash
rsync -a --delete \
  --exclude=node_modules --exclude=dist --exclude=wailsjs \
  --exclude=package-lock.json --exclude=package.json.md5 \
  ~/FRyans-Code/005-ExCS/12-tools/build-console/frontend/ \
  ~/temp/excs-build-console/frontend/
rsync -a --delete \
  ~/FRyans-Code/005-ExCS/12-tools/build-console/mockup/ \
  ~/temp/excs-build-console/mockup/
cd ~/temp/excs-build-console && git add -A && git commit -m "sync from main repo" && git push
```
