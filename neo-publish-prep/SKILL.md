---
name: neo-publish-prep
description: 内容发布准备技能（MVP版）。从本地素材生成平台文案+图片，输出到 07-内容发布/ 目录，创建 status.json。不依赖 X 抓取，本地内容直接驱动。用法：/neo-publish-prep --business 潜水|寿司 [--input 文件路径或主题文字]
---

# Neo-Publish-Prep · 内容发布准备（本地 MVP）

**定位**：每日内容生成层的最小可验证管道。输入本地素材 → 输出平台就绪文件包。

与 X 抓取、动态选题完全解耦，流程稳定后再接入上游数据源。

---

## 使用方式

```bash
# 潜水内容（自动从 divernet 抓取最新一篇）
/neo-publish-prep --business 潜水

# 潜水内容（指定本地文章）
/neo-publish-prep --business 潜水 --input ~/neo的商业/03-素材库系统/潜水新闻/divernet/crawl_20260306_125402/article_01/article.md

# 寿司内容（提供主题文字）
/neo-publish-prep --business 寿司 --input "本周新品上市：黑松露三文鱼寿司，仅99PHP"

# 寿司内容（不指定则使用默认模板）
/neo-publish-prep --business 寿司
```

---

## 执行流程

### Step 1：解析参数，确定业务线和素材来源

读取参数：
- `--business`：`潜水` 或 `寿司`（必填，缺省则询问用户）
- `--input`：本地文件路径 或 主题文字（可选）

初始化输出目录：
```
OUTPUT_DATE=$(date +%Y-%m-%d)
OUTPUT_DIR=~/neo的商业/07-内容发布/{business}/{OUTPUT_DATE}/
```
创建目录（如已存在则继续，不覆盖已有文件）。

---

### Step 2：读取素材内容

**A. business = 潜水**

若 `--input` 为文件路径 → 直接读取该文件。

若未指定 `--input` → 自动查找最新 divernet 文章：
```bash
# 找最新一个 crawl 目录下的 article_01/article.md
ls -t ~/neo的商业/03-素材库系统/潜水新闻/divernet/ \
  | head -1 | xargs -I{} \
  cat ~/neo的商业/03-素材库系统/潜水新闻/divernet/{}/article_01/article.md
```
读取文章内容（英文原文）。

**B. business = 寿司**

若 `--input` 为文字 → 直接使用该文字作为主题。

若未指定 → 使用默认模板主题：
```
"今日寿司特惠：新鲜三文鱼寿司 99PHP，每日限量！#Manila #Sushi"
```

---

### Step 3：生成平台文案

根据业务线调用 Claude 生成对应文案，保存为 txt 文件。

**潜水业务线 → 2份文案**

提示词模板：
```
你是潜水内容运营专家，请基于以下英文原文，生成两份中文社媒文案：

原文内容：{article_content}

【小红书文案】要求：
- 标题（含1-2个emoji，吸引眼球）
- 正文 200-280字，口语化，第一人称叙事
- 话题标签 5-8个（#潜水 #自由潜 #海洋探索 等相关标签）
- 结尾加互动问题

【微博文案】要求：
- 140字以内
- 保留1个核心事实/数据
- 结尾1个话题标签
```

保存：
- `xhs_文案.md`
- `weibo_文案.md`

**寿司业务线 → 2份文案**

提示词模板：
```
你是菲律宾本地美食营销专家，请基于以下主题生成两份文案：

品牌名称：新彩虹寿司（英文：New Rainbow Sushi）
主题：{topic}

【消费者文案（B2C）】要求（TikTok/Instagram用）：
- Taglish 风格（英文+塔加路语混用），口语化
- 包含价格锚点（如 99PHP）
- 情绪触发词（affordable, sarap, sulit）
- 1个明确 CTA（"Order now!" / "DM us!" 等）
- 总长 80-120字

【加盟招募文案（B2B）】要求（Facebook群组用）：
- 包含月收入数据（参考：加盟商月入 40,000-50,000 PHP）
- 低门槛叙事（"No experience needed", "We train you"）
- 行动召唤（"Message us for details"）
- 总长 100-150字
```

保存：
- `consumer_文案.md`
- `recruit_文案.md`

---

### Step 4：生成图片

调用 `/baoyu-image-gen` 生成图片。

**潜水业务线**：

```
/baoyu-image-gen
提示词：{提取文章核心场景，生成潜水氛围图}
--provider google
--aspect-ratio 1:1
--output ~/neo的商业/07-内容发布/潜水/{date}/xhs_01.png
```

再生成竖版（微博配图）：
```
--aspect-ratio 3:4
--output ~/neo的商业/07-内容发布/潜水/{date}/img_weibo.png
```

**寿司业务线**：

摄影风格基准（每次生成必须包含，见品牌摄影风格文件）：
```
风格关键词（固定附加到所有寿司图片 prompt 末尾）：
35mm film photography, Fuji Velvia reversal film color, rich saturated warm tones,
f/1.4 shallow depth of field, soft bokeh background, golden hour tropical light at 5pm,
slight film grain, not overly perfect, authentic street feel, imperfect natural composition,
tropical casual outfit, Manila golden dusk atmosphere, analog film aesthetic
```

竖版（TikTok/IG 2:3，移动端展示）：
```
/baoyu-image-gen
提示词：{本日主题场景描述}, New Rainbow Sushi stall, {风格关键词}
--provider google
--aspect-ratio 2:3
--output ~/neo的商业/07-内容发布/寿司/{date}/img_tiktok_2x3.png
```

方图版（Facebook 1:1）：
```
--aspect-ratio 1:1
--output ~/neo的商业/07-内容发布/寿司/{date}/img_facebook_1x1.png
```

> 如果 baoyu-image-gen 调用失败：在 status.json 中将 images 标记为 "failed"，继续执行后续步骤，不中断。

---

### Step 5：写入 status.json

```json
{
  "date": "{YYYY-MM-DD}",
  "business": "{潜水|寿司}",
  "source": "{文件路径 或 manual_topic}",
  "images": "ready|failed",
  "video": "pending_manual",
  "posted_platforms": [],
  "files": {
    "潜水": ["xhs_文案.md", "weibo_文案.md", "xhs_01.png", "img_weibo.png"],
    "寿司": ["consumer_文案.md", "recruit_文案.md", "img_tiktok_2x3.png", "img_facebook_1x1.png"]
  },
  "last_updated": "{ISO时间戳}"
}
```

保存到：`07-内容发布/{business}/{date}/status.json`

---

### Step 6：输出摘要

```
✅ 发布准备完成 ({business} · {date})

📁 输出目录：~/neo的商业/07-内容发布/{business}/{date}/

文案：
  ✓ {文案文件1}
  ✓ {文案文件2}

图片：
  ✓/✗ {图片文件1}（分辨率：{WxH}）
  ✓/✗ {图片文件2}

status.json：images={ready|failed}  video=pending_manual

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
下一步：
  1. 人工检查文案和图片质量
  2. 如需视频：手动放入 video 文件后将 status.json video 改为 ready
  3. AdsPower 读取此目录自动发布（10:00 触发）
```

---

## 容错规则

| 场景 | 处理方式 |
|---|---|
| divernet 无可读文章 | 提示用户手动提供主题，不中断 |
| baoyu-image-gen 失败 | status.images = "failed"，继续写文案，最后提示需手动补图 |
| 输出目录已存在同日文件 | 询问用户：覆盖 / 跳过 / 用时间戳后缀区分 |
| --business 参数缺失 | 询问用户选择业务线 |

---

## 输出文件速查

| 业务线 | 文件 | 用途 |
|---|---|---|
| 潜水 | `xhs_文案.md` | 小红书正文+标签 |
| 潜水 | `weibo_文案.md` | 微博文案 |
| 潜水 | `xhs_01.png` | 小红书配图 |
| 潜水 | `img_weibo.png` | 微博配图 |
| 寿司 | `consumer_文案.md` | TikTok/IG 消费者文案 |
| 寿司 | `recruit_文案.md` | Facebook 加盟招募文案 |
| 寿司 | `img_tiktok_2x3.png` | TikTok/IG 竖版图（2:3 移动端） |
| 寿司 | `img_facebook_1x1.png` | Facebook 方图 |
| 两者 | `status.json` | 发布控制文件（AdsPower 读取） |

---

## 路线图（后续叠加，不影响 MVP）

- **v1.0（当前）**：本地内容驱动，手动触发
- **v1.1**：接入 launchd 定时触发（23:00 夜间生成）
- **v2.0**：上游接入 neo-daily-brief 动态选题，选题 → 文案一体化
- **v2.1**：接入 Seedance 视频生成（条件：视频成功率 ≥ 90%）
