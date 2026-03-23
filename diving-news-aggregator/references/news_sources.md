# 潜水新闻源配置

## 专业潜水新闻源

### 1. ScubaBoard (https://www.scubaboard.com/)
**类型**: 潜水论坛
**更新频率**: 实时
**内容**: 
- 潜水装备讨论
- 潜点分享
- 技术交流
- 安全讨论
- 旅行经验

**抓取方式**: 网页抓取
**抓取路径**: 
- 最新话题: `/`
- 热门话题: `/forums/`
- 装备讨论: `/forums/equipment/`

### 2. DeeperBlue (https://www.deeperblue.com/)
**类型**: 潜水新闻门户
**更新频率**: 每日
**内容**:
- 潜水新闻
- 装备评测
- 培训信息
- 旅行指南
- 自由潜水

**抓取方式**: RSS Feed
**RSS URL**: `https://www.deeperblue.com/feed/`

### 3. PADI Blog (https://blog.padi.com/)
**类型**: 官方博客
**更新频率**: 每周
**内容**:
- PADI 官方资讯
- 潜水技巧
- 环保倡议
- 认证信息

**抓取方式**: RSS Feed
**RSS URL**: `https://blog.padi.com/feed/`

### 4. Sport Diver (https://www.sportdiver.com/)
**类型**: 潜水杂志
**更新频率**: 每周
**内容**:
- 潜水旅行
- 装备评测
- 水下摄影
- 海洋生物

**抓取方式**: 网页抓取
**抓取路径**: `/`

### 5. DAN (Divers Alert Network) (https://www.diversalertnetwork.org/)
**类型**: 安全与医疗
**更新频率**: 每周
**内容**:
- 潜水安全研究
- 医疗建议
- 事故分析
- 安全提醒

**抓取方式**: 网页抓取
**抓取路径**: `/news/`

## 通用新闻源（潜水相关内容）

### 6. Reddit 潜水子版块
**子版块列表**:
- r/scuba - 水肺潜水
- r/diving - 通用潜水
- r/freediving - 自由潜水
- r/underwaterphotography - 水下摄影

**抓取方式**: Reddit API
**API 端点**: `https://www.reddit.com/r/{subreddit}/hot.json`

### 7. Hacker News
**过滤关键词**: scuba, diving, underwater, marine
**抓取方式**: news-aggregator-skill
**内容类型**: 潜水相关的技术项目、装备创新

### 8. GitHub Trending
**过滤关键词**: scuba, diving, underwater, marine, ocean
**抓取方式**: news-aggregator-skill
**内容类型**: 潜水相关开源项目、计算工具

### 9. Product Hunt
**过滤关键词**: scuba, diving, underwater, ocean
**抓取方式**: news-aggregator-skill
**内容类型**: 潜水相关新产品、App

## RSS 源优先级

### 高优先级 (必抓取)
1. DeeperBlue RSS
2. PADI Blog RSS
3. ScubaBoard 最新话题

### 中优先级 (常规抓取)
4. Sport Diver
5. DAN 新闻
6. Reddit 潜水版块

### 低优先级 (可选)
7. 通用新闻源的潜水相关内容

## 抓取策略

### 时间安排
- **实时源**: ScubaBoard, Reddit (每小时检查)
- **RSS源**: DeeperBlue, PADI (每6小时检查)
- **网页源**: Sport Diver, DAN (每12小时检查)
- **通用源**: Hacker News, GitHub, Product Hunt (每日检查)

### 内容分类
1. **装备与技术**: 装备评测、技术讨论
2. **安全与培训**: 安全提醒、认证信息
3. **旅行与潜点**: 旅行攻略、潜点推荐
4. **海洋生物与摄影**: 生物知识、摄影技巧
5. **行业新闻**: 市场动态、新产品发布

### 质量控制
- 重复内容检测
- 内容时效性验证
- 关键词相关性评分
- AI 内容摘要和分类

## 抓取配置参数

### 请求头
```python
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.5",
    "Accept-Encoding": "gzip, deflate",
    "Connection": "keep-alive",
}
```

### 超时设置
- 连接超时: 10秒
- 读取超时: 30秒
- 总超时: 60秒

### 重试机制
- 最大重试次数: 3
- 重试间隔: 1秒、2秒、4秒 (指数退避)
- 重试状态码: 500, 502, 503, 504, 429

### 缓存策略
- RSS内容: 缓存1小时
- 网页内容: 缓存30分钟
- API数据: 缓存15分钟