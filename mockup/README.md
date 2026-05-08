# ExCS Build Console — Mockup v0.1

> 资深 PM/UX 视角设计 · 2026-05-05 · Tier 1.5 工作流 Step 1.5（PRD 与 DDD 之间插入）

## 目的

在 PRD 落定后、DDD 起草前，用可点击的 HTML mockup 把 PRD §3 功能范围翻译成「**可点不可点**」的视觉证据：

- 让用户提前发现"功能矛盾 / 缺失 / 多余"
- 让 DDD 据此更准地切模块边界（前端组件 vs 后端服务）
- 评审通过后冻结视觉，编码阶段不再二议

参考已被验证有效的 [`12-tools/p5.5-mockup/`](../../p5.5-mockup/) 模式。

## 目录结构

```
mockup/
├── README.md                          # 本文档
├── _shared.css                        # 设计系统（antd 5.x token 对齐）
├── index.html                         # 索引导航 + token 速查
├── 01-dashboard.html                  # 首屏：版本 / 上次构建 / 高频动作
├── 02-build-local.html                # 本机构建：target 勾选 + 双栏日志
├── 03-build-remote-windows.html       # 远程 Windows：Hosts + 纯 SSH 流可视化
├── 04-credentials.html                # 凭证管理：列表 / 备份 / 危险区 / 认领向导
└── 05-history.html                    # 构建历史：时间线 + 失败展开
```

打开方式：

```bash
open 12-tools/build-console/mockup/index.html
```

## 设计决策（资深 PM/UX 视角）

### 1. 用户唯一确定 → 砍掉 onboarding

唯一用户 = 作者本机自用。**不做**新手引导 / 欢迎页 / 教程。聚焦「90% 时间完成 10% 高频动作」：勾 target → 跑 → 看日志 → 拿包。

### 2. 信息架构（5 主入口 · 视觉权重不平均）

| 入口 | 视觉权重 | 理由 |
|---|---|---|
| 🏠 Dashboard | 中 | 30 秒看清状态 + 高频 CTA 直达 |
| 🔨 本机构建 | 高 | 最高频，要双栏日志 + sticky 控制条 |
| 🌐 远程 Windows | 中 | 流程要可见（rsync→SSH→SCP），降低不确定感 |
| 🔑 凭证管理 | **最高** | 红线 + 痛点（-2A keystore 丢失 → -3A 重备案）；单独 banner / age 备份 / 危险区 |
| 📜 构建历史 | 低 | list 即可，失败行展开内联诊断 |

### 3. 视觉基调

- antd 5.x token（`#1677ff` primary），但**不引入 antd 运行时**（mockup 是静态 HTML）
- 等宽字体 SF Mono / JetBrains Mono 用于：版本号 / 路径 / MD5 / 日志 / 时间戳——工具用户对等宽数字敏感
- **紧凑 ≠ 拥挤**：行高 1.5、卡片间距 16、padding 12-16；不学 admin 的"网页式"24-32 留白
- 状态色严格三色：✅ 绿 / ⚠️ 黄 / ❌ 红 + 🔵 进行中（呼吸动画）

### 4. 关键交互原则（防 keystore 丢失再次发生）

1. **凭证导入强校验**：MD5 必须命中 `credentials-index.md` 登记值，不一致直接 reject
2. **凭证 banner 不可隐藏**：到期 / 未备份 / 未轮换 顶部黄条，必须处理才能取消
3. **危险动作打字确认**：导出明文 / 清空凭证 / 远程触发要打字 keyword
4. **实时日志双栏**：左 step 进度（chevron）、右 终端流；底 sticky 暂停 / 复制 / 存盘
5. **失败行内联诊断**：构建历史里失败一行展开后，直接给出可能原因 + 建议 + 一键去凭证 / 抄给 Claude

### 5. v1 范围外（防 scope creep）

- ❌ Dark mode（token 留好切换路径，但不做样式）
- ❌ 系统通知中心 / Dock badge
- ❌ 多语言（作者中文）
- ❌ 自定义主题
- ❌ 实时趋势图 / 构建耗时 chart
- ❌ Cron 自动构建
- ❌ 工具自身 OTA 升级

## 评审 checklist（请用户逐条确认）

### 信息架构

- [ ] 5 主入口划分对吗？需要合并 / 拆分 / 重命名吗？
- [ ] Dashboard 的"高频动作"按钮 6 个够吗？需要加 / 减吗？
- [ ] 凭证管理放第 4 位（视觉权重最高）合理吗？

### 视觉

- [ ] antd 5.x 蓝（`#1677ff`）作 primary 色 OK 吗？还是希望换成更"工具感"的色（如 #3b82f6 / #0969da / #6366f1）？
- [ ] 紧凑布局合适吗？还是希望更宽松（往 admin 风格靠拢）？
- [ ] 等宽字体 SF Mono 有偏好替换吗？（JetBrains Mono / Cascadia Code / Menlo）

### 凭证模块（红线，重点审）

- [ ] §3.4.1 凭证条目 7 类够吗？（Android keystore / Apple cert / notary profile / ASC API / iOS profile / SSH × 2）
- [ ] 加密备份用 age 算法 OK 吗？（替代选项：openssl AES-256 / GPG）
- [ ] 危险区"打字 EXPORT 确认"模式接受吗？还是要 macOS Touch ID prompt？
- [ ] 认领向导 Step 2 的「自动从 ssh config 推断 SSH host」会不会引入误识别？需要默认全部不勾选要求人工逐条勾选吗？

### 远程 Windows

- [ ] 流程可视化（5 box）够清晰吗？还是需要展开成 step list？
- [ ] Host 卡片需要的健康检查 4 项够吗？（ping / SSH / ISCC.exe / 磁盘）

### 构建历史

- [ ] 失败行内联诊断的"建议下一步"够明确吗？要不要加"打开远程 SSH session 终端"快捷？
- [ ] "抄给 Claude" 这个按钮的语义清晰吗？（实际行为：把日志摘要 + 当前文件路径打包到剪贴板，方便粘到 Claude）

## 修订轮次记录

| 轮次 | 日期 | 关键变化 |
|---|---|---|
| v0.1 | 2026-05-05 | 初稿（5 页 + 索引 + 设计系统）·  PM/UX 视角设计决策 |

## 下一步（评审通过后）

1. 冻结 v0.1 视觉
2. 起草 DDD 草案（基于本 mockup 的组件树切模块）
3. DDD 通过 → 进入编码（Wails + Go + React/antd）
4. 编码完成后回头比对 mockup，未实现项写入 `12-tools/build-console/README.md` "已知差异"
