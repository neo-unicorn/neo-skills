---
name: neo-daily-brief
description: 每日热点选题简报技能。从 Twitter、HackerNews、ProductHunt、36Kr 四个数据源并行抓取热点，自动评分筛选，生成3-5个选题建议存入选题池。支持偏好过滤、去重、容错。
---

# Neo-Daily-Brief: 每日热点选题简报

从4个精选数据源并行抓取热点素材，自动生成3-5个选题建议。

## 使用方式

```
/neo-daily-brief
```

---

## 执行流程

### Step 1: 初始化

1. 获取当前日期，格式 `YYYYMMDD`
2. 读取选题偏好文件：`/Users/wulingwei/neo的商业/03-AI自动化/选题偏好.json`
   - 如果文件不存在，使用默认偏好：`preferred_topics: ["AI工具应用", "AI行业趋势", "科技产品评测"]`，`excluded_topics: ["敏感政治", "未证实传闻"]`
3. 读取选题池近7天已有选题用于去重：`/Users/wulingwei/neo的商业/01-选题管理系统/选题池/daily_*.md`

### Step 2: 并行抓取4个数据源

**关键：在单条消息中同时发出4个 Task 调用，使用 `run_in_background: true`，4个 Agent 独立执行、无共享状态、失败互不影响。**

在一条消息中同时发出以下4个 Task 工具调用：

#### Agent 1: Twitter 热点（subagent_type: general-purpose）

```
prompt: |
  使用 WebSearch 工具搜索过去24小时 AI 领域热点。执行以下搜索：

  1. WebSearch: "AI news today" (限定过去24小时)
  2. WebSearch: "LLM GPT Claude latest" (限定过去24小时)
  3. WebSearch: "DeepSeek AI agent" (限定过去24小时)

  从搜索结果中提取：
  - 话题标题
  - 简要描述（100字内）
  - 来源链接
  - 发布时间
  - 热度指标（如果有的话，转发/点赞数）

  输出格式为 JSON 数组：
  [
    {
      "title": "话题标题",
      "description": "简要描述",
      "source_url": "链接",
      "published_at": "时间",
      "heat_metrics": { "likes": 0, "retweets": 0 },
      "platform": "twitter"
    }
  ]

  最多返回15条结果。只返回 JSON，不要其他文字。
```

#### Agent 2: HackerNews（subagent_type: Bash）

```
prompt: |
  执行以下命令获取 HackerNews AI 相关热点：

  cd /Users/wulingwei/.claude/skills/news-aggregator-skill/scripts && python3 fetch_news.py --source hackernews --keyword "AI,LLM,GPT,Claude,DeepSeek,Agent" --limit 15 --deep

  将命令输出完整返回。如果命令失败，返回错误信息。
```

#### Agent 3: ProductHunt（subagent_type: Bash）

```
prompt: |
  执行以下命令获取 ProductHunt AI 工具热点：

  cd /Users/wulingwei/.claude/skills/news-aggregator-skill/scripts && python3 fetch_news.py --source producthunt --keyword "AI,productivity,developer,automation" --limit 15 --deep

  将命令输出完整返回。如果命令失败，返回错误信息。
```

#### Agent 4: 36Kr（subagent_type: Bash）

```
prompt: |
  执行以下命令获取 36Kr 中国AI/创投热点：

  cd /Users/wulingwei/.claude/skills/news-aggregator-skill/scripts && python3 fetch_news.py --source 36kr --keyword "AI,人工智能,大模型,GPT,创业,融资" --limit 15 --deep

  将命令输出完整返回。如果命令失败，返回错误信息。
```

### Step 3: 收集结果与容错

等待4个 Agent 返回（通过 Read 工具读取各 Agent 的 output_file）：

- **单源失败**：记录失败原因，继续使用其余源的结果
- **全部失败**：中止执行，向用户报告错误，**不写入任何文件**
- **至少1个源成功**：继续后续流程

将所有成功获取的结果合并为统一格式的条目列表。

### Step 4: 合并去重与偏好过滤

1. **合并**：将4个源的结果统一为条目列表，每条包含 `title, description, source_url, published_at, heat_metrics, platform`
2. **去重**：标题或核心关键词高度相似的条目合并，记录覆盖的源数量（多源覆盖加分）
3. **偏好过滤**：
   - 匹配 `preferred_topics` 的条目优先
   - 匹配 `excluded_topics` 的条目直接排除
4. **近期去重**：与选题池近7天已有选题标题对比，跳过高度相似的话题

### Step 5: 热度评分（100分制）

对过滤后的每个话题按以下维度评分：

| 维度 | 权重 | 评分规则 |
|------|------|----------|
| 平台热度 | 30% | 根据点赞/评论/points等原始指标，归一化到0-100。无数据则给50分底分 |
| 时效性 | 25% | 6小时内 = 100分，12小时内 = 60分，24小时内 = 20分，超过24小时 = 0分 |
| 选题偏好匹配度 | 20% | 完全匹配偏好关键词 = 100分，部分匹配 = 60分，无匹配 = 20分 |
| 多源覆盖 | 15% | 3个以上源覆盖 = 100分，2个源 = 60分，1个源 = 20分 |
| AI相关度 | 10% | 核心AI话题 = 100分，周边科技 = 50分，非相关 = 0分 |

**最终得分** = 各维度得分 x 权重 之和

### Step 6: 排序选择

1. 按最终得分从高到低排序
2. 选取前3-5个作为今日选题建议
3. 分配优先级：
   - 最高分：P0（今日必做）
   - 次高分：P1（建议今日完成）
   - 其余：P2（可延后）

### Step 7: 输出文件

#### 7a. 独立选题文件

每个选题建议存为独立 .md 文件。

**路径**: `/Users/wulingwei/neo的商业/01-选题管理系统/选题池/daily_YYYYMMDD_{序号}_{简短标题}.md`

**文件名中的简短标题**：取选题核心关键词，2-4个汉字或英文单词，用连字符连接，不含空格和特殊字符。

**文件内容格式**：

```markdown
---
date: YYYY-MM-DD
priority: P0
score: 87
sources: ["twitter", "hackernews"]
status: pending
---

# {选题标题}

## 推荐切入角度

1. **角度一**：{具体描述}
2. **角度二**：{具体描述}
3. **角度三**：{具体描述}（可选）

## 素材摘要

{200-300字的核心素材概述，包含关键事实、数据、引用}

## 热度评分

| 维度 | 得分 | 说明 |
|------|------|------|
| 平台热度 | {分数}/100 | {说明} |
| 时效性 | {分数}/100 | {说明} |
| 偏好匹配 | {分数}/100 | {说明} |
| 多源覆盖 | {分数}/100 | {说明} |
| AI相关度 | {分数}/100 | {说明} |
| **总分** | **{加权总分}**/100 | |

## 数据来源

| 来源 | 标题 | 链接 | 热度指标 |
|------|------|------|----------|
| {平台} | {原始标题} | {链接} | {指标} |

## 推荐信息

- **推荐优先级**: P0 / P1 / P2
- **推荐平台**: {微信公众号 / X / 小红书}（根据话题特征推荐）
- **时效窗口**: {如"24小时内发布效果最佳"或"3天内有效"}
```

#### 7b. 汇总文件

**路径**: `/Users/wulingwei/neo的商业/01-选题管理系统/选题池/daily_summary_YYYYMMDD.json`

```json
{
  "date": "YYYY-MM-DD",
  "generated_at": "ISO时间戳",
  "sources_status": {
    "twitter": "success",
    "hackernews": "success",
    "producthunt": "success",
    "36kr": "failed: timeout"
  },
  "total_raw_items": 45,
  "after_dedup": 32,
  "after_filter": 18,
  "selected_count": 4,
  "topics": [
    {
      "rank": 1,
      "title": "选题标题",
      "score": 87,
      "priority": "P0",
      "file": "daily_YYYYMMDD_01_简短标题.md",
      "sources": ["twitter", "hackernews"]
    }
  ]
}
```

### Step 8: 输出摘要

执行完成后，向用户展示简明摘要：

```
📊 每日选题简报 (YYYY-MM-DD)

数据源状态：Twitter ✓ | HackerNews ✓ | ProductHunt ✓ | 36Kr ✓
原始条目: 45 → 去重: 32 → 过滤: 18 → 入选: 4

┌─────┬──────────────────────┬──────┬──────┐
│ 优先 │ 选题                  │ 得分 │ 来源  │
├─────┼──────────────────────┼──────┼──────┤
│ P0  │ GPT-5 正式发布        │ 92   │ 3源  │
│ P1  │ Cursor 融资10亿美元    │ 78   │ 2源  │
│ P1  │ DeepSeek 开源新模型    │ 75   │ 2源  │
│ P2  │ AI Agent 开发框架对比  │ 65   │ 1源  │
└─────┴──────────────────────┴──────┴──────┘

文件已保存到: neo的商业/01-选题管理系统/选题池/

💡 使用 /neo-workflow --from-brief "daily_YYYYMMDD_01_GPT5发布.md" 启动写作流程
```

---

## 容错规则

| 场景 | 处理方式 |
|------|---------|
| 单个数据源超时或失败 | 跳过该源，使用其余源结果，在汇总中标注失败原因 |
| 全部4个源均失败 | 中止执行，不写入任何文件，向用户报告错误 |
| 选题偏好文件缺失 | 使用默认偏好：`preferred_topics: ["AI工具应用", "AI行业趋势", "科技产品评测"]` |
| fetch_news.py 不存在或报错 | 将该源标记为 failed，继续其他源 |
| 选题池目录不存在 | 自动创建目录 |
| 与近7天选题高度重复 | 跳过该选题，在日志中标注"跳过：与{日期}选题重复" |

---

## 依赖

| 组件 | 路径 | 用途 |
|------|------|------|
| fetch_news.py | `/Users/wulingwei/.claude/skills/news-aggregator-skill/scripts/fetch_news.py` | HackerNews / ProductHunt / 36Kr 抓取 |
| 选题偏好 | `/Users/wulingwei/neo的商业/03-AI自动化/选题偏好.json` | 话题过滤与匹配评分 |
| 选题池 | `/Users/wulingwei/neo的商业/01-选题管理系统/选题池/` | 输出目录 + 去重参考 |

---

## 版本历史

- **v1.0.0** (2026-02-07): 初始版本，4源并行抓取 + 热度评分 + 选题建议
