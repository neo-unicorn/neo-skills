---
name: sushi-weekly-content
description: 新彩虹寿司一键周内容生成。自动读取选题矩阵，生成7天文案+图片，输出到07-内容发布/寿司/。每周日23:00 launchd自动触发。用法：/sushi-weekly-content 或 /寿司推广 [--week YYYY-MM-DD] [--no-images]
aliases:
  - 寿司推广
---

# Sushi Weekly Content · 寿司周内容自动生成

**定位**：一次触发，生成完整一周寿司内容包（14篇文案 + 14张图 + 7个status.json）。

---

## 使用方式

```bash
# 中文命令（推荐）
/寿司推广

# 英文命令（等价）
/sushi-weekly-content

# 指定开始日期
/寿司推广 --week 2026-03-18

# 仅生成文案，跳过生图（网络不稳时）
/寿司推广 --no-images
```

---

## 品牌固定参数（每次运行必须遵守）

```
品牌名：新彩虹寿司 / New Rainbow Sushi
产品：鸡肉卷 + 鱼肉卷，99PHP/盒
B2C平台：TikTok + Instagram（Taglish，竖版2:3）
B2B平台：Facebook Groups（Taglish，方图1:1）
促销（活跃期）：🔥 30 days lang — ZERO franchise fee.
加盟商收入：20,000–50,000 PHP/月（视地点）
BPO区日销：60+ 盒/天
大米：日本北纬39°寒带低温产区，梦幻丽香（Yumepirika）品种
```

> 数据权威来源：`~/neo的商业/07-内容发布/寿司/00-选题库/品牌营销SOP.md`
> 运行前先读取该文件，确保数据最新。

---

## 图片风格固定参数

```
所有寿司图片必须附加以下后缀：
35mm film photography, Fuji Velvia reversal film color, rich saturated warm tones,
f/1.4 shallow depth of field, soft bokeh background, golden hour tropical light at 5pm,
slight film grain, not overly perfect, authentic street feel, imperfect natural composition,
tropical casual outfit, Manila golden dusk atmosphere, analog film aesthetic
```

---

## 执行流程

### Step 1：初始化

读取参数：
- `--week`：周起始日期（默认：下周一，即 `date -v+Mon +%Y-%m-%d`）
- `--no-images`：跳过生图步骤

读取状态文件，确定本周是第几周（用于选题轮转）：
```
状态文件：~/neo的商业/07-内容发布/寿司/00-选题库/.week-counter
格式：数字，从1开始，每次运行+1
若文件不存在，从第1周开始
```

生成7个输出目录（如已存在询问覆盖）：
```
~/neo的商业/07-内容发布/寿司/YYYY-MM-DD/（周一到周日）
```

---

### Step 2：选题分配

根据当前周数，从选题矩阵中取出本周7天的角度。

**B2C 零售选题矩阵（循环使用）**：

| 天数 | 角度 | 反常规钩子 |
|---|---|---|
| Day 1 | 价格震惊 | 寿司不是有钱人的食物 |
| Day 2 | 价格震惊 | 便宜≠不健康 |
| Day 3 | 价格震惊 | 省下的钱可以做什么 |
| Day 4 | 新品上市 | 菲律宾街边没见过这个口味 |
| Day 5 | 场景代入 | 一个人吃饭也可以很好 |
| Day 6 | 幕后制作 | 知道怎么做的才敢天天吃 |
| Day 7 | 新鲜溯源 | 街边摊也可以有餐厅品质 |
| Day 8 | 新鲜溯源 | 贵的不一定新鲜 |
| Day 9 | 顾客反应 | 第一次吃的人的真实表情 |
| Day 10 | 限时优惠 | 今天只剩X盒，明天不一定有 |
| Day 11 | 畅销背书 | 这是我们卖得最快的产品 |
| Day 12 | 对比型 | 同样的钱在马尼拉可以买什么 |
| Day 13 | 话题引流 | 马尼拉哪里有好吃的日料？ |
| Day 14 | 慈善联动 | 买一盒，我们也在做这些 |

**B2B 加盟选题矩阵（循环使用）**：

| 天数 | 角度 | 反常规钩子 |
|---|---|---|
| Day 1 | 收入诱惑 | 做食物生意不需要懂厨艺 |
| Day 2 | 收入拆解 | 选对地点，数字自己说话 |
| Day 3 | 打工vs创业 | 上班10年不如摆摊1年 |
| Day 4 | 社会证明 | 真实加盟商收入公示 |
| Day 5 | 选址逻辑 | 选址才是关键，不是品牌 |
| Day 6 | 消除疑虑 | 加盟前最担心的3个问题 |
| Day 7 | 故事型 | 从BPO员工到老板 |
| Day 8 | 回本速度 | 比你想的快得多 |
| Day 9 | 算账型 | 一个摊位一个月能赚多少 |
| Day 10 | FAQ型 | 加盟商最常问的5个问题 |
| Day 11 | 稀缺型 | 名额有限，这周最后机会 |
| Day 12 | 对比型 | BPO区 vs 社区摊位收益对比 |
| Day 13 | 零门槛 | 不需要懂——我们教 |
| Day 14 | 零加盟费收尾 | 30天结束倒计时 |

当前周数从 `.week-counter` 读取，计算本周每天对应矩阵中的第几天：
```
当日矩阵编号 = ((week_number - 1) × 7 + day_of_week - 1) % 14 + 1
```

---

### Step 3：生成文案（每天×2篇）

对每一天，调用 Claude 生成文案，遵守以下规则：

**文案规则**：
- 长度：5行以内，短句优先
- 语言：Taglish（英文+塔加禄语混用）
- 格式：中文原意对照表 + 完整发布版本
- B2B必须加：`🔥 30 days lang — ZERO franchise fee.`（活跃促销期）
- 数据：以品牌固定参数为准，不得自行发明数字

**B2C 提示词模板**：
```
你是菲律宾本地美食营销专家。
品牌：New Rainbow Sushi / 新彩虹寿司
产品：鸡肉卷 + 鱼肉卷，99PHP/盒
平台：TikTok / Instagram
今日角度：{angle}
反常规钩子：{hook}
要求：
- Taglish风格，口语化，5行以内
- 必须包含 99PHP 价格锚点
- 结尾有明确CTA（Order na / DM us）
- 输出格式：中文原意对照表 + 完整发布版本（含hashtags）
```

**B2B 提示词模板**：
```
你是菲律宾加盟招募营销专家。
品牌：New Rainbow Sushi / 新彩虹寿司
加盟商月收入：20,000–50,000 PHP（视地点）
平台：Facebook Groups
今日角度：{angle}
反常规钩子：{hook}
要求：
- Taglish风格，5行以内
- 结尾必须加：🔥 30 days lang — ZERO franchise fee.
- 结尾CTA：Message us
- 输出格式：中文原意对照表 + 完整发布版本（含hashtags）
```

保存文件：
- `~/neo的商业/07-内容发布/寿司/YYYY-MM-DD/consumer_文案.md`
- `~/neo的商业/07-内容发布/寿司/YYYY-MM-DD/recruit_文案.md`

---

### Step 4：生成图片（每天×2张，可用 --no-images 跳过）

调用 `baoyu-image-gen` 生成图片。

**B2C 图片（2:3竖版）**：
```bash
bun ~/.claude/skills/baoyu-image-gen/scripts/main.ts \
  --prompt "{当日主题场景}, New Rainbow Sushi stall, 99PHP price tag visible, {图片风格固定参数}" \
  --provider google \
  --ar 2:3 \
  --image ~/neo的商业/07-内容发布/寿司/YYYY-MM-DD/img_tiktok_2x3.png
```

**B2B 图片（1:1方图）**：
```bash
bun ~/.claude/skills/baoyu-image-gen/scripts/main.ts \
  --prompt "Filipino vendor at New Rainbow Sushi stall, {当日B2B场景}, {图片风格固定参数}" \
  --provider google \
  --ar 1:1 \
  --image ~/neo的商业/07-内容发布/寿司/YYYY-MM-DD/img_facebook_1x1.png
```

> 生图失败：status.json 中 images 标记为 failed，继续执行，不中断。

---

### Step 5：写入 status.json

每天生成一个：

```json
{
  "date": "YYYY-MM-DD",
  "business": "寿司",
  "week": {week_number},
  "b2c_angle": "{当日B2C角度}",
  "b2b_angle": "{当日B2B角度}",
  "images": "ready|failed",
  "video": "pending_manual",
  "posted_platforms": [],
  "files": [
    "consumer_文案.md",
    "recruit_文案.md",
    "img_tiktok_2x3.png",
    "img_facebook_1x1.png"
  ],
  "last_updated": "ISO时间戳"
}
```

---

### Step 6：更新周计数器

```bash
echo $((week_number + 1)) > ~/neo的商业/07-内容发布/寿司/00-选题库/.week-counter
```

---

### Step 7：输出周摘要

```
✅ 寿司周内容生成完成（第{N}周 · {起始日} ~ {结束日}）

📁 输出目录：~/neo的商业/07-内容发布/寿司/

文案：14篇（7天 × B2C + B2B）
图片：{成功数}/14张

各日状态：
  ✓ 2026-MM-DD  B2C: {角度}  B2B: {角度}  图片: ready/failed
  ...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
下一步：
  1. 人工检查文案和图片质量
  2. 确认后发布（或 AdsPower 定时发布）
  3. 视频分镜需单独运行 /sushi-video-storyboard
```

---

## 容错规则

| 场景 | 处理方式 |
|---|---|
| 品牌SOP文件不存在 | 使用Skill内嵌品牌参数继续，输出警告 |
| 生图失败 | status.images = failed，继续下一天 |
| 输出目录已有文件 | 询问用户：覆盖 / 跳过 / 时间戳后缀 |
| 网络超时 | 重试一次，仍失败则标记failed继续 |

---

## 定时运行配置（launchd · Mac Mini）

```xml
<!-- 保存至：~/Library/LaunchAgents/com.neo.sushi-weekly-content.plist -->
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.neo.sushi-weekly-content</string>
  <key>ProgramArguments</key>
  <array>
    <string>/usr/local/bin/claude</string>
    <string>-p</string>
    <string>/sushi-weekly-content</string>
  </array>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Weekday</key><integer>0</integer>
    <key>Hour</key><integer>23</integer>
    <key>Minute</key><integer>0</integer>
  </dict>
  <key>StandardOutPath</key>
  <string>/Users/wulingwei/neo的商业/logs/sushi-weekly-content.log</string>
  <key>StandardErrorPath</key>
  <string>/Users/wulingwei/neo的商业/logs/sushi-weekly-content-error.log</string>
  <key>WorkingDirectory</key>
  <string>/Users/wulingwei/neo的商业</string>
</dict>
</plist>
```

**安装命令**：
```bash
launchctl load ~/Library/LaunchAgents/com.neo.sushi-weekly-content.plist
```

---

## 路线图

- **v1.0（当前）**：手动触发，生成7天文案+图片
- **v1.1**：接入launchd，每周日23:00自动运行
- **v2.0**：接入慈善内容自动排期
- **v2.1**：视频分镜自动生成（/sushi-video-storyboard）
- **v3.0**：接入AdsPower，自动定时发布
