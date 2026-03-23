# SPEC — 技术规格标准
project: sushi-publish-pipeline
version: v0.1
date: 2026-03-13
status: draft

---

## 1. 运行环境

| 项目 | 规格 |
|---|---|
| 运行时 | Bun >= 1.0 |
| 语言 | TypeScript (strict mode) |
| 操作系统 | macOS (本机测试) → macOS Mac Mini (生产) |
| Node 兼容 | >= 20 |

---

## 2. 依赖清单

| 库 | 版本 | 用途 |
|---|---|---|
| `grammy` | ^1.x | Telegram Bot SDK |
| `playwright` | ^1.40 | AdsPower 浏览器自动化 |
| `zod` | ^3.x | status.json schema 校验 |
| `p-queue` | ^8.x | 发布任务队列限流 |
| `dayjs` | ^1.x | 日期处理 |

---

## 3. status.json Schema（状态机核心）

```typescript
// src/types/status.ts
export const StatusSchema = z.object({
  date:             z.string(),           // YYYY-MM-DD
  business:         z.literal("寿司"),
  week:             z.number(),
  b2c_angle:        z.string(),
  b2b_angle:        z.string(),
  review_state:     z.enum([
    "pending_review",   // 刚生成，等待 Telegram 审核
    "approved",         // 人工批准，待发布
    "skipped",          // 人工跳过
    "publishing",       // 正在发布中
    "posted",           // 全部发布完成
    "partial",          // 部分平台成功
    "failed"            // 全部失败
  ]),
  approved_by:      z.string().optional(),   // Telegram user_id
  approved_at:      z.string().optional(),   // ISO timestamp
  images:           z.enum(["ready", "failed"]),
  video:            z.enum(["pending_manual", "ready", "posted"]),
  posted_platforms: z.array(z.enum([
    "facebook", "instagram", "tiktok", "xiaohongshu"
  ])),
  publish_errors:   z.record(z.string()).optional(),
  files: z.array(z.string()),
  last_updated:     z.string(),              // ISO timestamp
});

export type Status = z.infer<typeof StatusSchema>;
```

---

## 4. 环境变量规范

```bash
# ~/.baoyu-skills/.env 或 pipeline/.env

# Telegram
TELEGRAM_BOT_TOKEN=        # @BotFather 获取
TELEGRAM_CHAT_ID=          # 审核人的 chat_id

# AdsPower
ADSPOWER_API_KEY=          # AdsPower Local API Key
ADSPOWER_BASE_URL=http://local.adspower.net:50325

# AdsPower Profile IDs（每个平台一个账号 Profile）
ADSPOWER_PROFILE_FACEBOOK=
ADSPOWER_PROFILE_INSTAGRAM=
ADSPOWER_PROFILE_TIKTOK=
ADSPOWER_PROFILE_XIAOHONGSHU=

# 内容路径
SUSHI_CONTENT_DIR=~/neo的商业/07-内容发布/寿司
```

---

## 5. 错误处理标准

| 场景 | 处理方式 |
|---|---|
| Telegram 发送失败 | 重试 3 次，间隔 5s；失败后写 error log，继续队列 |
| AdsPower 浏览器启动失败 | 重试 2 次；失败后 status → `failed`，Telegram 告警 |
| 平台发布超时（>120s） | 强制关闭 Profile，标记该平台 failed，继续下一平台 |
| status.json 损坏 | 备份原文件，重置为 `pending_review`，Telegram 告警 |

---

## 6. 日志规范

```
logs/
├── pipeline-YYYY-MM-DD.log     # 每日主日志
├── publish-errors.log          # 发布失败详情
└── telegram-callbacks.log      # Telegram 回调记录
```

格式：`[ISO时间] [LEVEL] [MODULE] message`

---

## 7. 文件命名约定

| 文件 | 命名规则 |
|---|---|
| B2C 文案 | `consumer_文案.md` |
| B2B 文案 | `recruit_文案.md` |
| TikTok/IG 图片 | `img_tiktok_2x3.png` |
| Facebook 图片 | `img_facebook_1x1.png` |
| 状态文件 | `status.json` |
| 促销文案 | `promo_*.md` |
