# WORKLOG — neo-xiaohongshu-push

> 工作记录规范：
> - 每次工作会话结束后追加一个日期节
> - 格式固定：**进展 / Bug / 下一步**
> - 推送规则：本地先存，有 GitHub remote 后执行 `git add WORKLOG.md && git commit -m "worklog: YYYY-MM-DD" && git push`

---

## 2026-03-20

### 目标
验证通过 Chrome CDP 自动将内容存入小红书草稿箱，建立3天稳定性测试计划。

### 进展

**方案调研**
- 排查 `xiaohongshu-cli v0.6.3` 的 `xhs post --private` 命令：图片上传成功，但笔记创建返回 HTTP 406
- 根因：XHS Kong 网关新增 `x-sign` header 验证，CLI 未实现，社区无公开实现
- 决策：放弃逆向 API 路线，改用 Chrome CDP 直接操控已登录的浏览器

**Chrome CDP 验证（账号：独角兽潜水UDC）**
- 连接方式：读取 `~/Library/.../DevToolsActivePort`，直接 WebSocket 连接，无需 AdsPower
- 完整流程验证通过：
  1. `DOM.setFileInputFiles` 上传图片 ✅
  2. React native input setter 填写标题 ✅（普通 `.value =` 赋值被 React 忽略，需用 `Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set`）
  3. `.tiptap.ProseMirror` 编辑器 focus + `Input.insertText` 填写正文 ✅
  4. 查找 `button[text='暂存离开']` 并点击 ✅，页面回到上传初始态确认保存成功

**产出**
- 创建 skill 目录：`~/.claude/skills/neo-xiaohongshu-push/`
- 脚本：`scripts/xhs-draft.mjs`（接受 `--title / --body / --image` 参数）
- Mac Reminders「Neo工作计划」列表：3天测试计划，共7条提醒（10:00 / 15:00 各一条）

### Bug & 坑

| # | 问题 | 原因 | 解决方法 |
|---|------|------|----------|
| 1 | `xhs post` 返回 406 | XHS 新增 `x-sign` Kong 网关签名 | 改用 CDP 浏览器方案 |
| 2 | React input 赋值无效 | React 劫持了原生 setter | 用 `Object.getOwnPropertyDescriptor` 绕过 |
| 3 | CDP `Allow debugging` 弹窗 | 每个新 Tab 首次连接需授权 | 复用已授权的 Tab，navigate 到 XHS |
| 4 | Mac Reminders 未收到通知 | 创建时间早于到期时间 | 重新设置为未来时间；需确认通知权限 |
| 5 | 草稿在网页笔记管理不可见 | XHS 草稿只在 App 草稿箱显示 | 手机 App 验证 |

### 下一步
- [ ] 手机 App 确认草稿可见
- [ ] 3天测试（2026-03-20 ~ 2026-03-22），每天2条，记录成功率
- [ ] 测试通过后接入 `08自动化自媒体工作流` 流水线
- [ ] GitHub 建独立私有 repo，配置 remote，启用 WORKLOG 推送
- [ ] 图片策略待定：AI 生成 vs 爬取真实新闻图

---

<!-- 新增记录请在此行上方添加，格式：## YYYY-MM-DD -->
