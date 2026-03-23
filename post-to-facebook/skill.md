---
name: post-to-facebook
description: 用 bb-browser 浏览器寄生式自动发帖到 Facebook 群组或主页。不需要 API Token，直接复用浏览器登录态。支持纯文字、带图片发帖，以及从寿司日常内容目录自动读取文案。触发词：「发 Facebook」「发到 FB 群组」「post to facebook」「推送 Facebook」「寿司 Facebook 发帖」。
---

# Post to Facebook（浏览器寄生式）

通过 bb-browser 控制已登录的 Chrome，模拟人工操作发帖到 Facebook 群组。
无需 API Token、无需 App Review、无需企业认证。

## 前提条件

1. bb-browser 已安装：`npm install -g bb-browser`
2. bb-browser Chrome 扩展已安装并启用（`chrome://extensions/`）
3. Chrome 中已登录 Facebook，且群组页面可访问
4. bb-browser daemon 运行中：`bb-browser daemon start`

## 默认配置

| 参数 | 默认值 |
|------|--------|
| 群组 ID | `1386502442841178`（New Rainbow Sushi Family - Parañaque） |
| 内容目录 | `07-内容发布/寿司/YYYY-MM-DD/` |
| 文案文件 | `consumer_文案.md` |
| 图片文件 | `img_fb_bogo_1x1.png`（如存在） |

## 执行流程

### Step 1：确认 bb-browser daemon 运行

```bash
bb-browser daemon status || bb-browser daemon start
```

### Step 2：解析今日文案

从寿司内容目录读取今日文案：

```bash
SKILL_DIR="$(dirname "$0")"
TODAY=$(date +%Y-%m-%d)
CONTENT_DIR="/Users/wulingwei/neo的商业/07-内容发布/寿司/${TODAY}"
MD_FILE="${CONTENT_DIR}/consumer_文案.md"
IMG_FILE="${CONTENT_DIR}/img_fb_bogo_1x1.png"
```

从 `## 完整发布版本` 章节下提取文案（去掉 markdown 格式符号）：

```bash
TEXT=$(awk '/^## 完整发布版本/{found=1; next} found && /^##/{exit} found{print}' "$MD_FILE" \
  | sed 's/\*\*//g' | sed '/^$/N;/^\n$/d' | sed '${/^$/d}')
```

如果没有今日目录，直接传入 `--text` 参数。

### Step 3：发布文字帖

```bash
bash "${SKILL_DIR}/scripts/fb_group_post.sh" "$TEXT" "${GROUP_ID:-1386502442841178}"
```

### Step 4（可选）：带图片发布

如果 `${IMG_FILE}` 存在，先上传图片再发文字：

```bash
bash "${SKILL_DIR}/scripts/fb_group_post_with_image.sh" "$TEXT" "$IMG_FILE" "${GROUP_ID:-1386502442841178}"
```

## 使用方式

### 自动读取今日寿司文案发帖

```
用户：发 Facebook
Agent：读取今日文案 → bb-browser 发帖 → 返回成功
```

### 手动指定内容

```
用户：发 Facebook，文案是「今天特价 99PHP，快来！」
Agent：直接用该文案 → bb-browser 发帖
```

### 指定群组

```
用户：发到 FB 群组 123456789
Agent：使用指定 group_id → bb-browser 发帖
```

### 带图片

```
用户：把今天的寿司图文发到 Facebook
Agent：读取文案 + 图片 → fb_group_post_with_image.sh
```

## 脚本说明

| 脚本 | 功能 |
|------|------|
| `scripts/fb_group_post.sh` | 纯文字发帖，动态检测 ref |
| `scripts/fb_group_post_with_image.sh` | 图文发帖（TODO） |

## 错误处理

| 错误 | 原因 | 解决 |
|------|------|------|
| `Chrome extension not connected` | daemon 未运行或扩展未启用 | `bb-browser daemon start`，检查扩展 |
| `Composer button not found` | 页面未加载完 | 等待后重试，或手动刷新群组页 |
| `发布按钮未找到` | Facebook UI 变更 | 运行 `bb-browser snapshot` 查最新 ref |
| 发帖后内容为空 | `type` 命令未触发 React 事件 | 重跑脚本 |

## 扩展：每日自动化

配合 launchd 每天定时发帖（需 Chrome 保持开启）：

```xml
<!-- ~/Library/LaunchAgents/com.neo.fb-daily-post.plist -->
<key>StartCalendarInterval</key>
<dict>
  <key>Hour</key><integer>9</integer>
  <key>Minute</key><integer>0</integer>
</dict>
```
