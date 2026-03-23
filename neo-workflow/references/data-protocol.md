# Neo Skill 数据交换协议 v1.0

定义 Neo 系列 Skill 之间的标准化 JSON 数据格式。

---

## 协议概览

```
neo-data-search → neo-title → neo-wright → neo-wright-review
     ↓               ↓            ↓              ↓
 trends.json   4d_analysis   draft.json     review.json
               + titles.json
```

---

## 1. neo-data-search 输出

**文件**: `.workflow/trends.json`

```json
{
  "version": "1.0",
  "skill": "neo-data-search",
  "timestamp": "2026-02-05T12:00:00Z",
  "topic": "AI副业",
  "trends": [
    {
      "platform": "weibo|zhihu|twitter|...",
      "keyword": "热点关键词",
      "heat_score": 85,
      "trend_direction": "rising|stable|declining",
      "sample_titles": ["标题1", "标题2"],
      "audience_sentiment": "positive|neutral|negative"
    }
  ],
  "recommended_angles": [
    {
      "angle": "切入角度描述",
      "reason": "推荐理由",
      "difficulty": "easy|medium|hard"
    }
  ]
}
```

---

## 2. neo-title 输出

### 2.1 四维分析

**文件**: `.workflow/4d_analysis.json`

```json
{
  "version": "1.0",
  "skill": "neo-title",
  "timestamp": "2026-02-05T12:05:00Z",
  "topic": "AI副业",
  "4d_analysis": {
    "philosophy": {
      "core_tension": "「想赚钱」vs「想要的生活需要钱」",
      "insight": "赚钱本身是自我实现的意志",
      "theories": ["尼采权力意志", "海德格尔向死而生"]
    },
    "psychology": {
      "emotions": ["焦虑", "期待", "不确定"],
      "cognitive_biases": ["损失厌恶", "从众心理"],
      "emotion_arc": "焦虑→认知→释然→行动",
      "needs_level": "安全需求与尊重需求之间"
    },
    "communication": {
      "framework": "AIDA",
      "attention_strategy": "痛点开场",
      "social_currency": ["可截图金句", "身份认同"],
      "narrative_type": "「我」+「朋友」穿插"
    },
    "sociology": {
      "identity_contrast": "打工人 vs 副业达人",
      "social_comparison": "比较优势理论",
      "sharing_motivation": "自我展示|帮助他人|信息差红利",
      "cultural_context": "躺平 vs 内卷"
    }
  }
}
```

### 2.2 标题列表

**文件**: `.workflow/titles.json`

```json
{
  "version": "1.0",
  "skill": "neo-title",
  "timestamp": "2026-02-05T12:05:00Z",
  "topic": "AI副业",
  "titles": [
    {
      "id": 1,
      "title": "一天无法赚到100万，但一天能让你想明白钱的事",
      "style": "认知升级",
      "hook_type": "重新定义预期",
      "target_emotion": "好奇+认同",
      "recommended": true
    },
    {
      "id": 2,
      "title": "如何用AI在2026年建立被动收入——专门写给不想996的人",
      "style": "干货承诺",
      "hook_type": "身份认同",
      "target_emotion": "期待",
      "recommended": false
    }
  ],
  "selected_id": null
}
```

---

## 3. neo-wright 输出

**文件**: `.workflow/draft.json`

```json
{
  "version": "1.0",
  "skill": "neo-wright",
  "timestamp": "2026-02-05T12:30:00Z",
  "topic": "AI副业",
  "title": "一天无法赚到100万，但一天能让你想明白钱的事",
  "4d_analysis_ref": ".workflow/4d_analysis.json",
  "structure": {
    "total_chapters": 7,
    "word_count_estimate": 5000
  },
  "chapters": [
    {
      "index": 0,
      "type": "intro",
      "title": "引子：为什么「努力赚钱」是最大的鸡汤",
      "content": "章节内容...",
      "word_count": 500,
      "theories_used": ["福柯规训理论"],
      "cases_used": [
        {
          "type": "personal",
          "summary": "我30个项目只成10个"
        }
      ]
    }
  ],
  "mini_scores": {
    "attraction": 8,
    "resonance": 7,
    "info_density": 8,
    "storytelling": 7,
    "cta": 6,
    "ai_taste": 7
  },
  "draft_path": ".workflow/draft.md"
}
```

---

## 4. neo-wright-review 输出

**文件**: `.workflow/review.json`

```json
{
  "version": "1.0",
  "skill": "neo-wright-review",
  "timestamp": "2026-02-05T13:00:00Z",
  "revision_round": 2,
  "input_draft": ".workflow/draft.md",
  "scores": {
    "attraction": {
      "score": 9,
      "comment": "开篇钩子有力",
      "suggestions": []
    },
    "resonance": {
      "score": 9,
      "comment": "情感共鸣强烈",
      "suggestions": []
    },
    "info_density": {
      "score": 9,
      "comment": "理论框架扎实",
      "suggestions": []
    },
    "storytelling": {
      "score": 8,
      "comment": "案例生动但可更丰富",
      "suggestions": ["增加一个反面案例"]
    },
    "cta": {
      "score": 9,
      "comment": "行动引导清晰",
      "suggestions": []
    },
    "ai_taste": {
      "score": 9,
      "comment": "语言自然",
      "suggestions": []
    }
  },
  "overall_score": 8.8,
  "passed": true,
  "ai_taste_fixes": [
    {
      "original": "在当今社会",
      "replacement": "现在",
      "reason": "AI常用套话"
    }
  ],
  "output_path": ".workflow/final.md",
  "report_path": ".workflow/review_report.md"
}
```

---

## 5. 配图输出协议

**文件**: `.workflow/images.json`

```json
{
  "version": "1.0",
  "skill": "baoyu-cover-image|baoyu-article-illustrator",
  "timestamp": "2026-02-05T13:30:00Z",
  "source": ".workflow/final.md",
  "cover": {
    "path": ".workflow/images/cover.png",
    "type": "conceptual",
    "style": "minimal-flat",
    "palette": "warm"
  },
  "illustrations": [
    {
      "id": 1,
      "path": ".workflow/images/01-infographic-leverage.png",
      "position": "after:chapter:3",
      "type": "infographic",
      "purpose": "visualization"
    }
  ]
}
```

---

## 6. 发布输出协议

**文件**: `.workflow/publish.json`

```json
{
  "version": "1.0",
  "timestamp": "2026-02-05T14:00:00Z",
  "source": ".workflow/final.md",
  "platforms": [
    {
      "platform": "wechat",
      "status": "published",
      "url": "https://mp.weixin.qq.com/s/xxx",
      "published_at": "2026-02-05T14:05:00Z"
    },
    {
      "platform": "x",
      "status": "published",
      "url": "https://x.com/neo/status/xxx",
      "type": "article",
      "published_at": "2026-02-05T14:10:00Z"
    }
  ]
}
```

---

## 通用字段

所有协议必须包含：

| 字段 | 类型 | 说明 |
|------|------|------|
| `version` | string | 协议版本，如 "1.0" |
| `skill` | string | 生成该文件的 Skill 名称 |
| `timestamp` | string | ISO 8601 格式时间戳 |

---

## 文件命名规范

| 文件 | 说明 |
|------|------|
| `*.json` | 结构化数据，用于 Skill 间传递 |
| `*.md` | 可读文档，用于最终输出 |
| `*_report.md` | 报告类文档 |

---

## 版本兼容

- 次版本更新（1.0 → 1.1）：向后兼容，新增字段
- 主版本更新（1.x → 2.0）：可能不兼容，需迁移
