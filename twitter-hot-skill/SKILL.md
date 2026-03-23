---
name: twitter-hot-skill
description: 专注英文博主AI、投资、自我成长3大领域的Twitter热点选题获取，每天9点自动提供20个精选选题
---

# Twitter Hot Skill - 选题专家

专门获取英文博主在AI、投资、自我成长3大领域的热点内容，每天早上9点自动生成20个优质选题。

## When to use

当用户需要以下功能时使用此技能：

- 每日选题：获取当天热点选题（20个）
- 领域监控：AI、投资、自我成长领域的最新趋势
- 英文博主追踪：关注英文高影响力博主的优质内容
- 定时任务：每天早上9点自动推送选题报告

## 核心领域定义

### 1. AI领域 🤖
**关键词**: AI, GPT, LLM, Claude, ChatGPT, OpenAI, DeepSeek, machine learning, artificial intelligence, AGI, neural networks
**重点博主**: @elonmusk, @sama,ylecun, @karpathy, @fchollet, @AndrewYNg
**内容类型**: 技术突破、模型发布、行业洞察、AI工具

### 2. 投资领域 💰  
**关键词**: investing, trading, stocks, crypto, bitcoin, ETF, portfolio, Warren Buffett, Charlie Munger, hedge funds, venture capital
**重点博主**: @pfizer, @VitalikButerin, @balajis, @naval, @tylercowen, @MorganHousel
**内容类型**: 市场分析、投资策略、加密货币、价值投资

### 3. 自我成长领域 🌱
**关键词**: productivity, habits, self-improvement, mindset, morning routine, learning, skills, mental health, focus, discipline
**重点博主**: @JamesClear, @AdamMGrant, @naval, @timferriss, @shaneaparrish, @JeffBezos
**内容类型**: 习惯养成、效率提升、学习方法、思维模式

## Instructions

### 每日选题工作流程

#### 步骤1：每日9点自动触发 (核心功能)
```bash
# 每天早上9点执行主脚本
python3 scripts/daily_topics_generator.py --time 09:00 --count 20
```

#### 步骤2：三大领域并行扫描
```bash
# AI领域选题 (7个)
python3 scripts/fetch_category_topics.py --category AI --count 7 --days 2

# 投资领域选题 (7个) 
python3 scripts/fetch_category_topics.py --category investing --count 7 --days 2

# 自我成长领域选题 (6个)
python3 scripts/fetch_category_topics.py --category self_growth --count 6 --days 2
```

#### 步骤3：筛选英文博主内容
- **语言过滤**: 只保留英文推文 (lang=en)
- **博主质量**: 粉丝数 > 10,000, 认证账户优先
- **内容质量**: 互动率 > 2%, 推文字数 > 50字符

### 选题评分算法

**基础评分 (100分制):**
- **互动数据** (40分): 点赞(1分) + 转发(3分) + 评论(2分)
- **影响力** (30分): 博主粉丝数 + 认证状态
- **时效性** (20分): 24小时内发布 + 增长趋势
- **相关性** (10分): 包含关键词 + 话题标签

**加权因子:**
- AI技术类: ×1.2
- 投资分析类: ×1.1  
- 自我成长方法论: ×1.0
- 突发新闻: ×1.5 (限时24小时)

### 每日选题报告格式

```markdown
# 🎯 每日选题报告 - 2024-01-15 09:00

## 🤖 AI领域 (7个选题)

### 1. [GPT-5即将发布，AGI时代加速到来](链接)
**来源**: @sama | **热度**: 85/100 | **时间**: 2小时前
**核心观点**: OpenAI CEO暗示GPT-5在多个维度超越人类专家
**可操作角度**: 
- 分析AGI对行业的影响
- 预测2024年AI发展趋势
- 普通人如何准备AGI时代

### 2. [Claude 3.5 Sonnet实测：编程能力跃升](链接)
**来源**: @fchollet | **热度**: 78/100 | **时间**: 4小时前
**核心观点**: 最新Claude模型在代码生成方面表现惊人
**可操作角度**:
- 测评对比各AI编程助手
- 程序员职业影响分析
- 开发效率提升案例

## 💰 投资领域 (7个选题)

### 8. [巴菲特最新持仓：大举买入科技股](链接)
**来源**: @MorganHousel | **热度**: 82/100 | **时间**: 3小时前
**核心观点**: 伯克希尔连续季度增持苹果、微软
**可操作角度**:
- 解读巴菲特投资逻辑变化
- 普通投资者如何跟进
- 科技股估值分析

### 9. [比特币ETF资金流入创历史新高](链接)
**来源**: @VitalikButerin | **热度**: 76/100 | **时间**: 5小时前
**核心观点**: 机构投资者加速配置加密资产
**可操作角度**:
- ETF对加密市场影响
- 个人投资者参与策略
- 风险评估与资产配置

## 🌱 自我成长领域 (6个选题)

### 15. [早起4:30的30天实验结果](链接)
**来源**: @JamesClear | **热度**: 79/100 | **时间**: 1小时前
**核心观点**: 早起显著提升生产力，但需要渐进式调整
**可操作角度**:
- 科学作息时间规划
- 习惯养成的关键节点
- 个人效率提升方案

## 📊 今日热点统计

- **总扫描推文**: 12,450条
- **精选选题**: 20个  
- **AI领域占比**: 35% (7个)
- **投资领域占比**: 35% (7个)
- **自我成长占比**: 30% (6个)
- **平均热度**: 76.8分

## 🚀 明日热点预测

基于当前趋势，明日可能出现的热点：
- AI工具集成类话题 (热度上升45%)
- 新兴市场投资机会 (关注度增长32%)
- 冬季健康管理方法 (季节性热点)

---
*报告生成时间: 2024-01-15 09:00 | 下次更新: 2024-01-16 09:00*
```

### 核心脚本配置

#### 1. 每日选题生成器
```bash
# 主脚本 - 每日9点运行
python3 scripts/daily_topics_generator.py
```

#### 2. 分类选题抓取
```bash
# AI领域专用
python3 scripts/fetch_ai_topics.py --min-heat 70 --count 7

# 投资领域专用  
python3 scripts/fetch_investing_topics.py --min-heat 70 --count 7

# 自我成长专用
python3 scripts/fetch_selfgrowth_topics.py --min-heat 70 --count 6
```

### 高影响力博主列表

#### AI领域重点关注
- @elonmusk (Tesla, SpaceX, xAI)
- @sama (OpenAI CEO)
- @ylecun (Meta AI Chief)
- @karpathy (Tesla AI Director)
- @fchollet (Google AI Research)
- @AndrewYNg (Coursera, Landing AI)

#### 投资领域重点关注  
- @MorganHousel (The Psychology of Money作者)
- @VitalikButerin (Ethereum创始人)
- @balajis (投资者,企业家)
- @naval (AngelList创始人)
- @tylercowen (经济学家)

#### 自我成长重点关注
- @JamesClear (Atomic Habits作者)
- @AdamMGrant (沃顿商学院教授)
- @timferriss (The 4-Hour Workweek作者)
- @shaneaparrish (Farnam Street创始人)
- @JeffBezos (Amazon创始人)

### 定时任务设置

```bash
# 设置每日9点定时任务 (使用cron)
0 9 * * * cd /path/to/twitter-hot-skill && python3 scripts/daily_topics_generator.py

# 或使用systemd服务
sudo systemctl enable twitter-topics-daily.service
```

### 输出配置

**文件输出位置**: `reports/daily_topics_YYYYMMDD.md`
**备份策略**: 保留最近30天报告
**格式支持**: Markdown (主要) + JSON (数据接口)

### 质量控制

1. **去重机制**: 同一事件的不同表述合并
2. **时效检查**: 48小时外的内容降低优先级  
3. **质量门槛**: 最低热度70分才能入选
4. **多样性保证**: 确保选题覆盖面和角度丰富性

### 紧急热点处理

当发现突发重大事件时，可随时运行：
```bash
python3 scripts/urgent_topics.py --query "breaking_news" --count 5
```

将立即生成热点选题补充到当日列表。
