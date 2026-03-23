# ADR — 架构决策记录
project: sushi-publish-pipeline
version: v0.1
date: 2026-03-13

> 每条 ADR 记录一个架构决策：为什么选这个、放弃了什么、后果是什么。

---

## ADR-001 · 用 Telegram 做审核入口，而非邮件/微信

**状态**: 已采纳

**背景**: 内容发布前需要人工确认，需要一个低摩擦的审核渠道。

**决策**: 使用 Telegram Bot，通过 inline keyboard 按钮审核。

**理由**:
- Telegram Bot API 免费、稳定、支持图片+按钮
- alma.now 原生支持 Telegram 连接
- 微信无法通过 API 发送交互消息
- 邮件缺乏实时性，无法做到审核后立即触发发布

**放弃的方案**: 微信（API 受限）、邮件（延迟高）、Web 后台（开发成本高）

**后果**: 需要用户在手机上保持 Telegram 通知开启。

---

## ADR-002 · 用 AdsPower + Playwright 发布，而非平台官方 API

**状态**: 已采纳

**背景**: 需要自动发布到 Facebook、Instagram、TikTok、小红书。

**决策**: 使用 AdsPower 管理浏览器 Profile，Playwright 模拟操作发布。

**理由**:
- Facebook Graph API 需要企业认证，审核周期长
- TikTok API 不对个人开放
- 小红书无官方 API
- AdsPower 提供已登录的浏览器沙箱，Playwright 接管后直接操作，等同人工操作
- 规避账号风控（每个 Profile 独立 IP + Cookie）

**放弃的方案**: 官方 API（覆盖不了所有平台）、直接 Puppeteer（账号安全风险高）

**后果**:
- 依赖 AdsPower 本地运行（需要 Mac Mini 常开）
- 平台 UI 变更可能导致选择器失效，需定期维护

---

## ADR-003 · status.json 作为流水线状态机

**状态**: 已采纳

**背景**: 多个模块（生成、审核、发布）需要共享状态，跨进程通信。

**决策**: 以文件系统上的 `status.json` 作为唯一状态存储，不引入数据库。

**理由**:
- 项目规模小，无需数据库
- status.json 与内容文件放在同一目录，便于人工检查和手动修改
- 文件系统天然支持跨进程读写（注意原子写入）
- 出故障时可以直接手动编辑 status.json 恢复

**放弃的方案**: SQLite（引入依赖）、Redis（需要常驻服务）、内存状态（跨进程共享困难）

**后果**:
- 高并发写入时需要文件锁（低频场景可接受）
- 需要 zod 校验防止手动编辑出错

---

## ADR-004 · 运行时选 Bun，不用 Node.js

**状态**: 已采纳

**背景**: 选择 TypeScript 运行时。

**决策**: 使用 Bun。

**理由**:
- 项目中已有大量 Bun 脚本（baoyu-image-gen 等）
- Bun 原生支持 TypeScript，无需 ts-node/tsx
- 启动速度更快，适合 launchd 频繁触发场景
- 与现有技术栈一致

**放弃的方案**: Node.js + tsx（多一个依赖）、Deno（生态不成熟）

---

## ADR-005 · 本机先测试，再迁移 Mac Mini

**状态**: 已采纳

**背景**: 系统首次构建，需要快速迭代调试。

**决策**: 所有开发和初始测试在用户本机进行，验证稳定后迁移 Mac Mini。

**理由**:
- 本机调试比 SSH 到 Mac Mini 效率高 10 倍
- AdsPower 本机已安装，便于直接测试 Playwright 脚本
- 迁移成本低：只需 scp 脚本 + 安装 launchd plist

**迁移 Checklist**:
- [ ] Mac Mini 安装 Bun
- [ ] Mac Mini 安装 AdsPower
- [ ] Mac Mini 配置各平台 Profile
- [ ] scp 整个 sushi-publish-pipeline 目录
- [ ] 安装 launchd plist
- [ ] 本机关闭 launchd，Mac Mini 开启

---

## ADR-006 · 发布顺序：Facebook → Instagram → TikTok → 小红书

**状态**: 已采纳

**背景**: 四个平台顺序发布，需要确定优先级。

**决策**: Facebook 最先，小红书最后，串行执行（并发=1）。

**理由**:
- Facebook 是 B2B 加盟招募主阵地，优先级最高
- Instagram 是 B2C 主平台，其次
- TikTok 视频为主，图片帖次要
- 小红书是中文用户，受众不同，失败影响最小
- 串行避免 AdsPower 同时开启多个 Profile 导致资源争抢

**后果**: 总发布耗时约 8-12 分钟（每平台 2-3 分钟）

---

## ADR-007 · 发布自动化路线图：AdsPower 先行，手机 RPA 备选

**状态**: 已采纳

**背景**: baoyu-skills 系列无小红书发布 skill；各平台官方 API 覆盖有限。需要确定长期自动化路线。

**决策**:
- **Phase 1（当前）**: AdsPower + Playwright，PC 端网页模拟发布
- **Phase 2（未来研究）**: 手机 RPA 物理操作（如 ADB + UI Automator / iOS Shortcuts + 屏幕录制回放）

**理由**:
- AdsPower 已有完整 Local API，Playwright 接入成熟，可快速实现
- 手机 RPA 更接近真实用户行为，风控识别率低，但开发复杂度更高
- 先跑通 PC 端验证业务逻辑，再评估手机 RPA 的投入产出比

**放弃的方案（当前阶段）**: 手机 RPA（开发成本高，先用 AdsPower 验证流程）

**后续触发条件**（满足任一即启动 Phase 2 研究）:
- AdsPower 被平台封号率 > 20%
- 平台 UI 频繁变更导致 Playwright 脚本维护成本过高
- 小红书发布成功率持续低于 80%
