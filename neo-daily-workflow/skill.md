---
name: neo-daily-workflow
description: 每日写作完整工作流（5 Gate 半自动模式）。从热点抓取→反常规认知选题→标题→写作→评审→配图→发布，一键驱动全流程。支持 --from 跳转任意阶段、--quick 快速模式、--platform 预设发布平台。产出物自动归档到 01-内容生产/010-每日产出/YYYY-MM-DD/。
---

# Neo-Daily-Workflow: 每日写作完整工作流

每天只需运行一次，自动完成从选题到发布的全链路内容创作。

## 使用方式

```
/neo-daily-workflow
```

### 参数支持

| 参数 | 说明 |
|------|------|
| `--from 写作` | 跳过选题和标题，直接从写作阶段开始 |
| `--from 配图` | 从图片生成开始（需指定文章路径或已有终稿） |
| `--from 发布` | 从发布开始（需已有文章和图片） |
| `--quick` | 全程使用快速模式（neo-wright-8，减少交互） |
| `--platform 公众号,X` | 预设发布平台，跳过 GATE 5 平台选择询问 |
| `--no-images` | 跳过图片生成（GATE 4 直接进入 GATE 5） |

### 示例

```bash
# 完整流程
/neo-daily-workflow

# 快速模式（适合时间紧张时）
/neo-daily-workflow --quick

# 只发某些平台
/neo-daily-workflow --platform 公众号,X

# 从写作开始（已有选题和标题）
/neo-daily-workflow --from 写作

# 快速模式 + 预设平台
/neo-daily-workflow --quick --platform 公众号
```

---

## 工作流架构（5 Gate 节点）

```
/neo-daily-workflow [参数]
         │
         ▼
╔════════════════════════════════════╗
║  GATE 1：反常规认知选题              ║
╚════════════════════════════════════╝
  调用：neo-daily-brief 抓取热点素材
  生成：10 个反常规认知选题
  用户操作：选数字 / 修改 / 自定义输入
         │
         ▼
╔════════════════════════════════════╗
║  GATE 2：标题选择                   ║
╚════════════════════════════════════╝
  调用：neo-title（基于选定选题）
  生成：10 个差异化标题（含类型标注）
  用户操作：选数字 / 融合修改 / 自定义
         │
         ▼
  [自动] 写作模式询问（单次确认）
    A. 快速版 → neo-wright-8（一次输出完整文章）
    B. 完整版 → neo-wright（分章节，更高质量）
  （--quick 参数自动选 A，跳过询问）
         │
         ▼
  [自动链] neo-wright 写作 → neo-wright-review 评审
  （无人工干预，循环至各维度 ≥ 9 分，最多3轮）
         │
         ▼
╔════════════════════════════════════╗
║  GATE 3：审稿                       ║
╚════════════════════════════════════╝
  展示：终稿全文 + 评审报告（各维度评分）
  用户操作：
    - "通过" → 进入下一步
    - "修改：[意见]" → 重新生成对应章节后再次展示
    - 直接编辑文字后 "继续"
         │
         ▼
╔════════════════════════════════════╗
║  GATE 4：选择生成哪些图片           ║
╚════════════════════════════════════╝
  展示菜单（多选，输入字母）：
    A. 封面图     → baoyu-cover-image
    B. 文章配图   → baoyu-article-illustrator
    C. 小红书图卡 → baoyu-xhs-images（10 张信息卡）
    D. 信息图     → baoyu-infographic
    E. 跳过图片
  [自动] 并行生成所有选中的图片类型
         │
         ▼
╔════════════════════════════════════╗
║  GATE 5：选择发布平台 + 确认推送    ║
╚════════════════════════════════════╝
  展示菜单（多选）：
    1. 微信公众号 → baoyu-post-to-wechat
    2. X/Twitter  → baoyu-post-to-x（自动拆 Thread）
    3. 小红书     → 提示手动发布（图卡已在 GATE 4 生成）
    4. 仅存档，不发布
  （--platform 参数预设后跳过此询问，直接确认发布）
         │
         ▼
  [自动] 生成当日产出归档报告
  保存至：01-内容生产/010-每日产出/YYYY-MM-DD/
```

---

## 详细执行流程

### 初始化

```
1. 获取当前日期 YYYY-MM-DD
2. 创建归档目录：
   /Users/wulingwei/neo的商业/01-内容生产/010-每日产出/{YYYY-MM-DD}/
3. 初始化工作流状态文件：
   .workflow/daily-status.json（记录当日进度，支持断点续传）
4. 解析命令行参数（--from、--quick、--platform、--no-images）
5. 根据 --from 参数跳转到对应 GATE
```

---

### GATE 1：反常规认知选题

**触发条件**：`--from` 未指定 或 `--from 选题`

#### Step 1a: 抓取热点素材

调用 neo-daily-brief 技能，获取当日热点素材（4源并行抓取）。

如果 neo-daily-brief 已在今日运行并生成选题池文件，直接读取这些文件作为素材来源，无需重复抓取。

读取路径：`/Users/wulingwei/neo的商业/01-选题管理系统/选题池/daily_{YYYYMMDD}_*.md`

#### Step 1b: 生成反常规认知选题

基于热点素材，生成10个**反常规认知选题**。

每个选题必须明确3个字段：

```
① [选题标题]
   打破认知：[常规认知是什么] → [反常规论点]
   情绪触点：[焦虑/惊喜/愤怒/好奇/共鸣]（目标读者的情绪反应）

示例：
① Block 裁员反而涨股——好公司裁员是进攻，不是溃败
   打破认知：裁员 = 公司遇到问题 → 裁员是战略聚焦，是进攻信号
   情绪触点：焦虑（我的工作会不会也被裁？）

② 全市最好的学校，正在批量制造下一批被裁的员工
   打破认知：好学校 = 好未来 → 名校优化的是服从性，正好被AI替代
   情绪触点：家长焦虑（花大钱择校到底有没有用？）
```

**生成规则**：
- 每个选题的"打破认知"中，X（常规认知）必须是目标读者真实持有的认知，不能是稻草人
- 反常规论点要有具体支撑（数据/案例/逻辑链），不能只是颠覆为颠覆
- 情绪触点要具体到人群，不能泛写"引起共鸣"
- 10个选题覆盖不同切入角度，避免同质化

#### Step 1c: 展示并等待用户选择

```
向用户展示10个选题（含"打破认知"和"情绪触点"字段）

用户操作：
- 输入数字（1-10）：选中该选题
- 输入"修改 ①"加修改意见：调整后确认
- 直接输入自定义选题：使用用户提供的选题继续
- 输入"重新生成"：重新生成10个选题
```

保存选定选题到：`.workflow/selected_topic.md`
更新状态：`gates.gate_1 = "completed"`

---

### GATE 2：标题选择

**触发条件**：GATE 1 完成后，或 `--from 标题`

#### Step 2a: 生成标题

调用 neo-title skill，基于选定选题生成10个差异化标题。

传入上下文：
- 选题标题
- 打破认知字段（用于标题写法参考）
- 情绪触点（用于标题情绪定向）

#### Step 2b: 展示并等待用户选择

```
向用户展示10个标题（含类型标注，如：悬念型/数字型/反问型/故事型）

用户操作：
- 输入数字（1-10）：选中该标题
- 输入"融合 ①③"：融合两个标题的元素
- 直接输入自定义标题
- 输入"重新生成"：重新生成10个标题
```

保存选定标题到：`.workflow/selected_title.txt`
更新状态：`gates.gate_2 = "completed"`

---

### 写作模式选择（自动，单次确认）

如果未传入 `--quick` 参数，询问用户：

```
问题: "请选择写作模式"
A. 快速版（neo-wright-8）——一次输出完整文章，约2000字，适合时效性强的内容
B. 完整版（neo-wright）——分章节精雕细琢，约3500-5000字，适合深度内容（推荐）
```

如果传入 `--quick`，自动选 A，跳过询问。

保存写作模式到：`.workflow/write_mode.txt`（"quick" 或 "full"）

---

### 自动链：写作 → 评审

**无人工干预，自动连续执行。**

#### 写作阶段

**快速模式（neo-wright-8）**：
```
1. 读取 .workflow/selected_topic.md 和 .workflow/selected_title.txt
2. 调用 /neo-wright-8，传入选题和标题
3. 输出草稿到 .workflow/draft.md
4. 自动继续评审阶段
```

**完整模式（neo-wright）**：
```
1. 读取 .workflow/selected_topic.md 和 .workflow/selected_title.txt
2. 调用 /neo-wright，传入选题和标题，生成7-9章节大纲后分章节写作
3. 输出草稿到 .workflow/draft.md
4. 自动继续评审阶段
```

#### 评审阶段

```
1. 读取 .workflow/draft.md
2. 调用 /neo-wright-review，传入草稿内容
3. 循环修订直到所有维度 ≥ 9 分（最多3轮）
4. 输出终稿到 .workflow/final.md
5. 输出评审报告到 .workflow/review_report.md
```

自动链完成后，输出摘要：
```
写作+评审已完成

标题: {选中标题}
字数: {字数}
评审轮次: {轮次}
最终评分: {各维度分数}

终稿已保存到 .workflow/final.md
```

---

### GATE 3：审稿

展示给用户：
1. 终稿全文（`.workflow/final.md` 内容）
2. 评审报告摘要（各维度评分 + 关键修改说明）

```
用户操作：
- 输入"通过" → 进入 GATE 4
- 输入"修改：[具体意见]" → 对指定章节或段落重新生成，再次展示
- 直接在文字上注明修改意见后输入"继续" → 按意见修改后进入 GATE 4
```

更新终稿（如有修改）到：`.workflow/final.md`
更新状态：`gates.gate_3 = "completed"`

---

### GATE 4：图片生成选择

**如果传入 `--no-images`，跳过此步骤，直接进入 GATE 5。**

展示菜单（支持多选，输入字母组合，如 "AC"）：

```
请选择要生成的图片类型（可多选，输入字母组合）：

A. 封面图          → baoyu-cover-image（1张，文章主视觉）
B. 文章配图        → baoyu-article-illustrator（按章节数量，3-6张）
C. 小红书图卡      → baoyu-xhs-images（10张信息卡，适合小红书发布）
D. 信息图          → baoyu-infographic（1张，适合转发传播）
E. 跳过图片生成

示例：输入 "AC" = 生成封面图 + 小红书图卡
```

确认后，**在单条消息中同时发出所有选中类型的 Task 调用（并行执行）**：

#### Task Agent A: 封面图
```
subagent_type: general-purpose
prompt: |
  读取 .workflow/final.md 的文章内容。
  调用 /baoyu-cover-image .workflow/final.md
  将封面图保存到 01-内容生产/010-每日产出/{YYYY-MM-DD}/cover.png
```

#### Task Agent B: 文章配图
```
subagent_type: general-purpose
prompt: |
  读取 .workflow/final.md 的文章内容。
  调用 /baoyu-article-illustrator .workflow/final.md
  将配图保存到 01-内容生产/010-每日产出/{YYYY-MM-DD}/illustrations/
```

#### Task Agent C: 小红书图卡
```
subagent_type: general-purpose
prompt: |
  读取 .workflow/final.md 的文章内容。
  调用 /baoyu-xhs-images .workflow/final.md
  将图卡保存到 01-内容生产/010-每日产出/{YYYY-MM-DD}/xhs-cards/
```

#### Task Agent D: 信息图
```
subagent_type: general-purpose
prompt: |
  读取 .workflow/final.md 的文章内容。
  调用 /baoyu-infographic .workflow/final.md
  将信息图保存到 01-内容生产/010-每日产出/{YYYY-MM-DD}/infographic.png
```

等待所有图片 Task 完成后，展示各类图片的预览路径，并询问是否需要重新生成某一类。

更新状态：`gates.gate_4 = "completed"`

---

### GATE 5：发布平台选择

**如果传入 `--platform` 参数，跳过询问，直接展示选定平台并请用户确认发布。**

展示菜单（支持多选）：

```
请选择发布平台：

1. 微信公众号    → baoyu-post-to-wechat（图文排版自动处理）
2. X/Twitter    → baoyu-post-to-x（自动拆分为 Thread 格式）
3. 小红书        → 提示手动发布（图卡已生成，提供发布指南）
4. 仅存档，不发布
```

确认后，**在单条消息中同时发出所有选中平台的 Task 调用（并行执行）**：

#### Task Agent 1: 微信公众号
```
subagent_type: general-purpose
prompt: |
  读取 .workflow/final.md 和 01-内容生产/010-每日产出/{YYYY-MM-DD}/cover.png
  调用 /baoyu-post-to-wechat，传入文章内容和封面图
  记录发布状态到 .workflow/publish_status.json
```

#### Task Agent 2: X/Twitter
```
subagent_type: general-purpose
prompt: |
  读取 .workflow/final.md
  调用 /baoyu-post-to-x --article .workflow/final.md
  记录发布状态到 .workflow/publish_status.json
```

如果选择了小红书，输出提示：
```
小红书发布指南：
图卡已保存至：01-内容生产/010-每日产出/{YYYY-MM-DD}/xhs-cards/
请手动打开小红书 App，按以下步骤发布：
1. 选择"图文"类型
2. 上传 xhs-cards/ 目录下的图片（共10张，按序号排列）
3. 标题建议使用：{选定标题}（小红书版）
4. 添加标签：#AI #...
```

更新状态：`gates.gate_5 = "completed"`

---

### 归档报告（自动执行）

所有平台发布完成（或选择仅存档）后，自动生成当日产出归档报告：

**路径**：`/Users/wulingwei/neo的商业/01-内容生产/010-每日产出/{YYYY-MM-DD}/daily-report.md`

**内容**：
```markdown
---
date: YYYY-MM-DD
workflow_version: neo-daily-workflow v1.0
completed_at: ISO时间戳
---

# {YYYY-MM-DD} 每日产出报告

## 选题
- 选题标题：{选定选题}
- 打破认知：{打破认知字段}
- 情绪触点：{情绪触点}

## 标题
- 最终标题：{选定标题}

## 写作
- 写作模式：快速版 / 完整版
- 字数：{字数}
- 评审轮次：{轮次}
- 最终评分：{各维度分数}

## 产出物路径
- 终稿：01-内容生产/010-每日产出/{YYYY-MM-DD}/draft.md
- 封面图：01-内容生产/010-每日产出/{YYYY-MM-DD}/cover.png（如有）
- 文章配图：01-内容生产/010-每日产出/{YYYY-MM-DD}/illustrations/（如有）
- 小红书图卡：01-内容生产/010-每日产出/{YYYY-MM-DD}/xhs-cards/（如有）
- 信息图：01-内容生产/010-每日产出/{YYYY-MM-DD}/infographic.png（如有）

## 发布状态
| 平台 | 状态 | 备注 |
|------|------|------|
| 微信公众号 | 已发布 / 未发布 | {发布时间或跳过原因} |
| X/Twitter  | 已发布 / 未发布 | {发布时间或跳过原因} |
| 小红书     | 手动发布 / 未发布 | {提示手动操作} |
```

同时将终稿复制到归档目录：
`01-内容生产/010-每日产出/{YYYY-MM-DD}/draft.md`

---

## 产出物归档目录结构

```
01-内容生产/010-每日产出/
└── {YYYY-MM-DD}/
    ├── daily-report.md        # 当日工作流完整记录
    ├── draft.md               # 终稿
    ├── cover.png              # 封面图（如生成）
    ├── illustrations/         # 文章配图（如生成）
    ├── xhs-cards/             # 小红书图卡（如生成）
    ├── infographic.png        # 信息图（如生成）
    └── publish-status.json    # 各平台发布状态
```

---

## 状态管理

工作流状态保存在：`/Users/wulingwei/neo的商业/.workflow/daily-status.json`

```json
{
  "version": "1.0",
  "date": "YYYY-MM-DD",
  "mode": "full",
  "quick_mode": false,
  "platform_preset": null,
  "gates": {
    "gate_1": "completed",
    "gate_2": "completed",
    "gate_3": "pending",
    "gate_4": "pending",
    "gate_5": "pending"
  },
  "selected_topic": "选题标题",
  "selected_title": "最终标题",
  "write_mode": "full",
  "images_generated": ["cover", "xhs-cards"],
  "published_to": ["wechat", "x"],
  "archive_dir": "01-内容生产/010-每日产出/YYYY-MM-DD"
}
```

---

## --from 参数跳转规则

| 参数值 | 跳过内容 | 从哪里开始 | 前提条件 |
|--------|---------|-----------|---------|
| （无参数）| 无 | GATE 1 | 无 |
| `--from 选题` | 无 | GATE 1 | 无 |
| `--from 标题` | GATE 1 | GATE 2 | 用户提供选题 |
| `--from 写作` | GATE 1、GATE 2 | 写作模式选择 | 用户提供选题和标题 |
| `--from 配图` | GATE 1-3 | GATE 4 | 已有终稿文件 |
| `--from 发布` | GATE 1-4 | GATE 5 | 已有终稿和图片 |

当 `--from 写作` 时：
```
1. 询问用户提供选题（或读取已有 .workflow/selected_topic.md）
2. 询问用户提供标题（或读取已有 .workflow/selected_title.txt）
3. 进入写作模式选择
```

---

## 错误处理

| 情况 | 处理方式 |
|------|---------|
| neo-daily-brief 抓取失败 | 提示用户手动输入选题方向，继续生成选题 |
| 写作 Skill 调用失败 | 标记失败，停止流程，提示用户 |
| 评审未达标（3轮后） | 输出当前最佳版本，在 GATE 3 提示用户 |
| 图片并行 Task 部分失败 | 标记失败的子任务，成功的继续，提示用户 |
| 发布并行 Task 失败 | 标记失败平台，在归档报告中记录 |
| 归档目录创建失败 | 报错并提示用户手动创建 |

---

## 依赖 Skill

| Skill | 用途 | 调用节点 |
|-------|------|---------|
| neo-daily-brief | 抓取热点素材 | GATE 1 |
| neo-title | 生成差异化标题 | GATE 2 |
| neo-wright | 分章节深度写作 | 自动链（完整模式） |
| neo-wright-8 | 单篇快速写作 | 自动链（快速模式） |
| neo-wright-review | 评审与去AI味 | 自动链 |
| baoyu-cover-image | 封面图 | GATE 4（并行） |
| baoyu-article-illustrator | 文章配图 | GATE 4（并行） |
| baoyu-xhs-images | 小红书图卡 | GATE 4（并行） |
| baoyu-infographic | 信息图 | GATE 4（并行） |
| baoyu-post-to-wechat | 微信发布 | GATE 5（并行） |
| baoyu-post-to-x | X/Twitter 发布 | GATE 5（并行） |

---

## 版本历史

- **v1.0.0** (2026-02-27): 初始版本，5 Gate 半自动工作流，反常规认知选题，产出物归档到 01-内容生产/010-每日产出
