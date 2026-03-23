# PRD-EXECUTION — 落地任务拆解
project: sushi-publish-pipeline
version: v0.1
date: 2026-03-13

> 每个 Task 编写成独立 prompt，喂给 codex CLI / gemini CLI / droid CLI 执行。

---

## Task 分配原则

| CLI 工具 | 适合任务 |
|---|---|
| `codex` | TypeScript 逻辑代码、类型定义、工具函数 |
| `gemini` | 文案处理、内容格式转换、平台适配文案 |
| `droid` | Playwright 自动化脚本、浏览器操作 |

---

## PHASE 1 · Telegram 审核模块（v0.1）

### T-01 · status.json 状态管理器
```
执行者: codex CLI
文件: src/status-manager.ts

prompt: 根据 docs/SPEC.md 中的 StatusSchema，
实现 StatusManager class，包含：
- read(date: string): Status
- update(date: string, patch: Partial<Status>): void
- listPending(): Status[]
- listApproved(): Status[]
路径：~/neo的商业/07-内容发布/寿司/YYYY-MM-DD/status.json
使用 zod 校验，读写失败时抛出带上下文的错误。
```

### T-02 · Telegram Bot 推送器
```
执行者: codex CLI
文件: src/telegram-notifier.ts

prompt: 使用 grammy 实现 TelegramNotifier class。
功能：
- sendDailyReview(date, status): 推送图片+文案+4个审核按钮
  按钮：[✅ 全部批准] [❌ 全部跳过] [✅ 仅B2C] [✅ 仅B2B]
- sendPublishResult(date, results): 推送发布结果摘要
- sendAlert(message): 推送告警消息
图片路径从 status.files 读取。
文案从 consumer_文案.md / recruit_文案.md 中提取「完整发布版本」章节。
环境变量：TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
```

### T-03 · Telegram Callback 处理器
```
执行者: codex CLI
文件: src/telegram-callback-handler.ts

prompt: 实现 callback_query 处理器。
- approve_all   → status.review_state = "approved", approved_platforms = all
- skip_all      → status.review_state = "skipped"
- approve_b2c   → status.review_state = "approved", approved_platforms = [instagram, tiktok, xiaohongshu]
- approve_b2b   → status.review_state = "approved", approved_platforms = [facebook]
批准后立即触发 publishQueue.add(date)
回调后编辑原 Telegram 消息，显示操作结果。
```

### T-04 · 文案解析器
```
执行者: gemini CLI
文件: src/copy-parser.ts

prompt: 实现 parseCopy(filePath: string, platform: Platform) 函数。
从 .md 文件中提取「完整发布版本」章节的纯文本内容。
Platform = "facebook" | "instagram" | "tiktok" | "xiaohongshu"
- facebook: 取 Facebook 版本章节
- instagram/tiktok: 取 TikTok/Instagram 版本章节
- xiaohongshu: 取 B2C 版本，将 Taglish 内容替换为同义中文（gemini 翻译）
返回: { text: string, hashtags: string[] }
```

---

## PHASE 2 · AdsPower 发布模块（v0.2-v0.3）

### T-05 · AdsPower API 客户端
```
执行者: codex CLI
文件: src/adspower-client.ts

prompt: 实现 AdsPowerClient class。
Local API base: http://local.adspower.net:50325
方法：
- startProfile(profileId: string): Promise<{ wsEndpoint: string, debugPort: number }>
- stopProfile(profileId: string): Promise<void>
- listProfiles(): Promise<Profile[]>
使用 ADSPOWER_API_KEY 认证。
自动重试 2 次，超时 30s。
```

### T-06 · Facebook 发布器
```
执行者: droid CLI
文件: src/publishers/facebook.ts

prompt: 实现 FacebookPublisher class，使用 Playwright。
接收 wsEndpoint（来自 AdsPower）连接已登录的 Facebook 浏览器 Profile。
步骤：
1. 导航到 facebook.com
2. 点击「创建帖子」
3. 上传图片（img_facebook_1x1.png）
4. 填写文案（从 copy-parser 获取）
5. 点击发布
6. 等待确认，截图保存到 YYYY-MM-DD/screenshots/facebook.png
超时 120s，失败时截图并抛出错误。
```

### T-07 · Instagram 发布器
```
执行者: droid CLI
文件: src/publishers/instagram.ts

prompt: 实现 InstagramPublisher class，使用 Playwright。
使用 instagram.com 网页版（非移动端）。
步骤：
1. 点击「新建帖子」
2. 上传图片（img_tiktok_2x3.png）
3. 填写文案，添加 hashtags
4. 点击分享
截图保存到 screenshots/instagram.png
```

### T-08 · TikTok 发布器
```
执行者: droid CLI
文件: src/publishers/tiktok.ts

prompt: 实现 TikTokPublisher class，使用 Playwright。
使用 tiktok.com 网页版上传图片帖（Photo Mode）。
步骤：
1. 导航到 tiktok.com/creator 上传页面
2. 选择图片模式
3. 上传 img_tiktok_2x3.png
4. 填写描述文案 + hashtags
5. 发布
注意：TikTok 网页端上传有时需要等待处理，设置 timeout 90s。
```

### T-09 · 小红书发布器
```
执行者: droid CLI
文件: src/publishers/xiaohongshu.ts

prompt: 实现 XiaohongshuPublisher class，使用 Playwright。
使用 creator.xiaohongshu.com 创作者中心。
步骤：
1. 导航到图文发布页
2. 上传图片
3. 填写标题（文案第一行）
4. 填写正文（copy-parser 输出的中文版本）
5. 添加话题标签
6. 发布
```

---

## PHASE 3 · 流水线编排（v0.4）

### T-10 · 主流水线编排器
```
执行者: codex CLI
文件: src/pipeline.ts

prompt: 实现 SushiPublishPipeline class，编排所有模块。
方法：
- notifyReview(date): 推送 Telegram 审核通知
- publishApproved(date): 读取 approved_platforms，依次调用对应 Publisher
  使用 p-queue 限流（并发=1，避免 AdsPower 冲突）
- runDaily(): 扫描所有 pending_review 的 status.json，依次 notifyReview
入口命令：
  bun run src/pipeline.ts --notify YYYY-MM-DD
  bun run src/pipeline.ts --publish YYYY-MM-DD
  bun run src/pipeline.ts --daily
```

### T-11 · 启动脚本
```
执行者: codex CLI
文件: scripts/run.sh

prompt: 编写 bash 启动脚本，加载 .env，执行 pipeline。
支持参数：notify / publish / daily
日志追加到 ~/neo的商业/logs/sushi-pipeline-YYYY-MM-DD.log
```

---

## PHASE 4 · Mac Mini 部署（v1.0）

### T-12 · launchd plist
```
执行者: codex CLI
文件: scripts/com.neo.sushi-pipeline.plist

prompt: 生成 launchd plist。
- 每日 21:00 执行 --daily（通知审核）
- WorkingDirectory: ~/neo的商业
- 日志路径: ~/neo的商业/logs/
安装命令写入 README.md
```
