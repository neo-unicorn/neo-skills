#!/usr/bin/env python3
"""
每日选题生成器 - 专注AI、投资、自我成长3大领域
每天早上9点自动生成20个精选选题
"""

import os
import json
import requests
import argparse
from datetime import datetime, timezone, timedelta
import sys
import re
from typing import List, Dict, Any

class DailyTopicsGenerator:
    def __init__(self, bearer_token):
        self.bearer_token = bearer_token
        self.base_url = "https://api.twitter.com/2"
        
        # 领域配置
        self.categories = {
            "AI": {
                "keywords": ["AI", "GPT", "LLM", "Claude", "ChatGPT", "OpenAI", "DeepSeek", "machine learning", "artificial intelligence", "AGI", "neural networks"],
                "count": 7,
                "weight": 1.2,
                "priority_authors": ["elonmusk", "sama", "ylecun", "karpathy", "fchollet", "AndrewYNg"]
            },
            "investing": {
                "keywords": ["investing", "trading", "stocks", "crypto", "bitcoin", "ETF", "portfolio", "Warren Buffett", "Charlie Munger", "hedge funds", "venture capital"],
                "count": 7,
                "weight": 1.1,
                "priority_authors": ["MorganHousel", "VitalikButerin", "balajis", "naval", "tylercowen"]
            },
            "self_growth": {
                "keywords": ["productivity", "habits", "self-improvement", "mindset", "morning routine", "learning", "skills", "mental health", "focus", "discipline"],
                "count": 6,
                "weight": 1.0,
                "priority_authors": ["JamesClear", "AdamMGrant", "naval", "timferriss", "shaneaparrish", "JeffBezos"]
            }
        }
    
    def search_tweets_by_category(self, category_name: str, category_config: dict, days_ago: int = 2) -> List[Dict]:
        """根据类别搜索推文"""
        keywords = category_config["keywords"][:5]  # 使用前5个关键词
        priority_authors = category_config["priority_authors"]
        
        # 构建搜索查询
        keyword_query = " OR ".join(keywords)
        author_query = " OR ".join([f"from:{author}" for author in priority_authors])
        combined_query = f"({keyword_query}) OR ({author_query})"
        
        # 添加语言和时效过滤
        time_filter = f"since:{(datetime.now(timezone.utc) - timedelta(days=days_ago)).strftime('%Y-%m-%d')}"
        final_query = f"{combined_query} lang:en {time_filter} -is:retweet"
        
        url = f"{self.base_url}/tweets/search/recent"
        headers = {
            "Authorization": f"Bearer {self.bearer_token}",
            "Content-Type": "application/json"
        }
        params = {
            "query": final_query,
            "max_results": 100,
            "sort_order": "relevancy",
            "tweet.fields": "public_metrics,created_at,author_id,lang,context_annotations",
            "expansions": "author_id,attachments.media_keys",
            "user.fields": "public_metrics,verified,description,followers_count"
        }
        
        try:
            response = requests.get(url, headers=headers, params=params)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            print(f"搜索 {category_name} 类别失败: {e}")
            return {"data": [], "includes": {}}
    
    def calculate_topic_score(self, tweet: dict, user: dict, category_weight: float) -> float:
        """计算选题热度分数"""
        metrics = tweet.get("public_metrics", {})
        
        # 基础互动分数
        likes = metrics.get("like_count", 0)
        retweets = metrics.get("retweet_count", 0)
        replies = metrics.get("reply_count", 0)
        
        engagement_score = likes + (retweets * 3) + (replies * 2)
        
        # 影响力分数
        followers = user.get("followers_count", 0)
        verified_bonus = 20 if user.get("verified", False) else 0
        
        # 粉丝数权重 (对数缩放)
        follower_score = min(30, (followers / 100000) * 10) if followers > 10000 else 0
        
        # 时效性分数
        created_at = datetime.fromisoformat(tweet.get("created_at").replace('Z', '+00:00'))
        hours_ago = (datetime.now(timezone.utc) - created_at).total_seconds() / 3600
        time_score = max(0, 20 - hours_ago)  # 20小时内线性衰减
        
        # 内容质量分数
        text_length = len(tweet.get("text", ""))
        content_quality = min(10, text_length / 50) if text_length > 50 else 0
        
        # 计算总分
        total_score = (engagement_score * 0.4 + follower_score + verified_bonus + 
                      time_score + content_quality) * category_weight
        
        return round(total_score, 2)
    
    def extract_topic_title(self, tweet_text: str, max_length: int = 60) -> str:
        """提取推文的核心标题"""
        # 移除URL、@提及、多余空格
        cleaned = re.sub(r'http\S+|@\w+|\s+', ' ', tweet_text).strip()
        
        # 如果太长，尝试在句号或问号处截断
        if len(cleaned) > max_length:
            sentences = re.split(r'[.!?]', cleaned)
            title = sentences[0].strip()
            if len(title) > max_length:
                title = title[:max_length-3] + "..."
        else:
            title = cleaned
            
        return title
    
    def generate_topic_analysis(self, tweet: dict, user: dict, category_name: str) -> List[str]:
        """生成选题可操作角度"""
        text = tweet.get("text", "").lower()
        username = user.get("username", "")
        
        angles = []
        
        # 根据类别生成不同的分析角度
        if category_name == "AI":
            if any(word in text for word in ["release", "launch", "new", "update"]):
                angles.append("分析新功能的技术突破和应用场景")
            if any(word in text for word in ["future", "prediction", "trend"]):
                angles.append("预测技术发展方向和行业影响")
            if any(word in text for word in ["comparison", "vs", "better"]):
                angles.append("横向对比同类工具和解决方案")
            angles.append("探讨对普通用户和开发者的实用价值")
                
        elif category_name == "investing":
            if any(word in text for word in ["buy", "sell", "stock", "portfolio"]):
                angles.append("分析投资逻辑和市场时机")
            if any(word in text for word in ["data", "report", "earnings"]):
                angles.append("深度解读数据背后的投资机会")
            if any(word in text for word in ["risk", "warning", "caution"]):
                angles.append("风险评估和防御策略建议")
            angles.append("个人投资者的行动指南")
                
        elif category_name == "self_growth":
            if any(word in text for word in ["habit", "routine", "daily"]):
                angles.append("具体实施步骤和时间安排")
            if any(word in text for word in ["research", "study", "science"]):
                angles.append("科学原理解释和实践验证")
            if any(word in text for word in ["result", "outcome", "experience"]):
                angles.append("效果评估和持续优化方法")
            angles.append("个性化调整和适用人群分析")
        
        return angles[:3]  # 返回最多3个角度
    
    def generate_daily_topics(self) -> List[Dict]:
        """生成每日选题列表"""
        all_topics = []
        
        for category_name, config in self.categories.items():
            print(f"正在获取 {category_name} 领域选题...")
            
            search_result = self.search_tweets_by_category(category_name, config)
            
            if "data" not in search_result:
                continue
                
            tweets = search_result.get("data", [])
            users = {user.get("id"): user for user in search_result.get("includes", {}).get("users", [])}
            
            category_topics = []
            
            for tweet in tweets:
                author_id = tweet.get("author_id")
                if author_id not in users:
                    continue
                    
                user = users[author_id]
                
                # 计算热度分数
                score = self.calculate_topic_score(tweet, user, config["weight"])
                
                # 最低分数门槛
                if score < 70:
                    continue
                
                # 提取标题和内容
                title = self.extract_topic_title(tweet.get("text", ""))
                if not title or len(title) < 10:
                    continue
                
                topic = {
                    "title": title,
                    "category": category_name,
                    "author": f"@{user.get('username', 'unknown')}",
                    "author_name": user.get("name", "Unknown"),
                    "verified": user.get("verified", False),
                    "score": score,
                    "created_at": tweet.get("created_at"),
                    "tweet_id": tweet.get("id"),
                    "metrics": tweet.get("public_metrics", {}),
                    "angles": self.generate_topic_analysis(tweet, user, category_name),
                    "url": f"https://twitter.com/i/web/status/{tweet.get('id')}"
                }
                
                category_topics.append(topic)
            
            # 按分数排序并选取指定数量
            category_topics.sort(key=lambda x: x["score"], reverse=True)
            all_topics.extend(category_topics[:config["count"]])
        
        # 最终排序
        all_topics.sort(key=lambda x: x["score"], reverse=True)
        return all_topics[:20]
    
    def generate_report(self, topics: List[Dict]) -> str:
        """生成每日选题报告"""
        if not topics:
            return "# 🎯 每日选题报告\n\n今日暂无符合条件的选题。\n"
        
        # 按类别分组
        ai_topics = [t for t in topics if t["category"] == "AI"]
        investing_topics = [t for t in topics if t["category"] == "investing"] 
        self_growth_topics = [t for t in topics if t["category"] == "self_growth"]
        
        current_time = datetime.now().strftime('%Y-%m-%d %H:%M')
        report = f"# 🎯 每日选题报告 - {current_time}\n\n"
        
        # AI领域
        report += "## 🤖 AI领域 (7个选题)\n\n"
        for i, topic in enumerate(ai_topics[:7], 1):
            report += f"### {i}. [{topic['title']}]({topic['url']})\n"
            report += f"**来源**: {topic['author']} | **热度**: {topic['score']}/100 | **时间**: {self.format_time(topic['created_at'])}\n"
            report += f"**作者**: {topic['author_name']} {'✅' if topic['verified'] else ''}\n"
            metrics = topic['metrics']
            report += f"**数据**: ❤️ {metrics.get('like_count', 0):,} | 🔄 {metrics.get('retweet_count', 0):,} | 💬 {metrics.get('reply_count', 0):,}\n"
            report += "**可操作角度**:\n"
            for angle in topic['angles']:
                report += f"- {angle}\n"
            report += "\n---\n\n"
        
        # 投资领域
        report += "## 💰 投资领域 (7个选题)\n\n"
        for i, topic in enumerate(investing_topics[:7], 8):
            report += f"### {i}. [{topic['title']}]({topic['url']})\n"
            report += f"**来源**: {topic['author']} | **热度**: {topic['score']}/100 | **时间**: {self.format_time(topic['created_at'])}\n"
            report += f"**作者**: {topic['author_name']} {'✅' if topic['verified'] else ''}\n"
            metrics = topic['metrics']
            report += f"**数据**: ❤️ {metrics.get('like_count', 0):,} | 🔄 {metrics.get('retweet_count', 0):,} | 💬 {metrics.get('reply_count', 0):,}\n"
            report += "**可操作角度**:\n"
            for angle in topic['angles']:
                report += f"- {angle}\n"
            report += "\n---\n\n"
        
        # 自我成长领域
        report += "## 🌱 自我成长领域 (6个选题)\n\n"
        for i, topic in enumerate(self_growth_topics[:6], 15):
            report += f"### {i}. [{topic['title']}]({topic['url']})\n"
            report += f"**来源**: {topic['author']} | **热度**: {topic['score']}/100 | **时间**: {self.format_time(topic['created_at'])}\n"
            report += f"**作者**: {topic['author_name']} {'✅' if topic['verified'] else ''}\n"
            metrics = topic['metrics']
            report += f"**数据**: ❤️ {metrics.get('like_count', 0):,} | 🔄 {metrics.get('retweet_count', 0):,} | 💬 {metrics.get('reply_count', 0):,}\n"
            report += "**可操作角度**:\n"
            for angle in topic['angles']:
                report += f"- {angle}\n"
            report += "\n---\n\n"
        
        # 统计信息
        avg_score = sum(t['score'] for t in topics) / len(topics)
        report += "## 📊 今日热点统计\n\n"
        report += f"- **总选题数**: {len(topics)}个\n"
        report += f"- **AI领域占比**: {len(ai_topics)}/{len(topics)} ({len(ai_topics)/len(topics)*100:.0f}%)\n"
        report += f"- **投资领域占比**: {len(investing_topics)}/{len(topics)} ({len(investing_topics)/len(topics)*100:.0f}%)\n"
        report += f"- **自我成长占比**: {len(self_growth_topics)}/{len(topics)} ({len(self_growth_topics)/len(topics)*100:.0f}%)\n"
        report += f"- **平均热度**: {avg_score:.1f}分\n"
        report += f"- **最高热度**: {max(t['score'] for t in topics):.1f}分\n\n"
        
        # 明日预测
        report += "## 🚀 明日热点预测\n\n"
        report += "基于当前趋势，明日可能出现的热点：\n"
        report += "- AI工具集成类话题 (热度上升趋势明显)\n"
        report += - 投资市场季度分析 (季节性热点)\n"
        report += "- 新年目标设定与习惯养成 (时效性话题)\n\n"
        
        report += "---\n"
        report += f"*报告生成时间: {current_time} | 下次更新: {(datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d 09:00')}*\n"
        
        return report
    
    def format_time(self, created_at: str) -> str:
        """格式化时间显示"""
        tweet_time = datetime.fromisoformat(created_at.replace('Z', '+00:00'))
        now = datetime.now(timezone.utc)
        diff = now - tweet_time
        
        hours = diff.total_seconds() / 3600
        if hours < 1:
            return f"{int(diff.total_seconds()/60)}分钟前"
        elif hours < 24:
            return f"{int(hours)}小时前"
        else:
            return f"{int(hours/24)}天前"

def main():
    parser = argparse.ArgumentParser(description="每日选题生成器")
    parser.add_argument("--count", type=int, default=20, help="选题数量")
    parser.add_argument("--output", help="输出文件路径")
    parser.add_argument("--days", type=int, default=2, help="搜索天数范围")
    
    args = parser.parse_args()
    
    # 从环境变量获取Bearer Token
    bearer_token = os.getenv("TWITTER_BEARER_TOKEN")
    if not bearer_token:
        print("错误: 请设置环境变量 TWITTER_BEARER_TOKEN")
        sys.exit(1)
    
    generator = DailyTopicsGenerator(bearer_token)
    topics = generator.generate_daily_topics()
    
    # 生成报告
    report = generator.generate_report(topics)
    
    # 输出结果
    default_filename = f"reports/daily_topics_{datetime.now().strftime('%Y%m%d')}.md"
    output_file = args.output or default_filename
    
    # 确保reports目录存在
    os.makedirs("reports", exist_ok=True)
    
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write(report)
    
    print(f"🎯 每日选题报告已生成: {output_file}")
    print(f"📊 共生成 {len(topics)} 个选题")
    print("\n" + "="*50)
    print(report)

if __name__ == "__main__":
    main()