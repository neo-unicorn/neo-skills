#!/usr/bin/env python3
"""
紧急热点处理脚本 - 发现突发重大事件时立即生成选题
"""

import os
import json
import requests
import argparse
from datetime import datetime, timezone, timedelta
import sys

class UrgentTopicsGenerator:
    def __init__(self, bearer_token):
        self.bearer_token = bearer_token
        self.base_url = "https://api.twitter.com/2"
    
    def search_breaking_news(self, query: str, hours_ago: int = 6, count: int = 10):
        """搜索突发新闻"""
        time_filter = f"since:{(datetime.now(timezone.utc) - timedelta(hours=hours_ago)).strftime('%Y-%m-%d_%H:%M')}"
        search_query = f"{query} {time_filter} lang:en -is:retweet min_engagement:1000"
        
        url = f"{self.base_url}/tweets/search/recent"
        headers = {
            "Authorization": f"Bearer {self.bearer_token}",
            "Content-Type": "application/json"
        }
        params = {
            "query": search_query,
            "max_results": min(count, 100),
            "sort_order": "relevancy",
            "tweet.fields": "public_metrics,created_at,author_id,lang,context_annotations",
            "expansions": "author_id",
            "user.fields": "public_metrics,verified,username,followers_count"
        }
        
        try:
            response = requests.get(url, headers=headers, params=params)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            print(f"搜索突发新闻失败: {e}")
            return {"data": [], "includes": {}}
    
    def generate_urgent_report(self, query: str, count: int = 5):
        """生成紧急选题报告"""
        search_result = self.search_breaking_news(query, 6, count * 2)
        
        if "data" not in search_result or not search_result["data"]:
            return f"# 🚨 紧急热点报告\n\n关于 '{query}' 的突发新闻暂未发现。\n"
        
        tweets = search_result.get("data", [])
        users = {user.get("id"): user for user in search_result.get("includes", {}).get("users", [])}
        
        # 筛选高质量推文
        urgent_topics = []
        
        for tweet in tweets:
            author_id = tweet.get("author_id")
            if author_id not in users:
                continue
                
            user = users[author_id]
            metrics = tweet.get("public_metrics", {})
            
            # 计算紧急度分数
            total_engagement = metrics.get("like_count", 0) + metrics.get("retweet_count", 0) + metrics.get("reply_count", 0)
            
            if total_engagement > 500:  # 降低门槛用于紧急情况
                urgent_topics.append({
                    "title": tweet.get("text", "")[:100] + "...",
                    "author": f"@{user.get('username', 'unknown')}",
                    "author_name": user.get("name", "Unknown"),
                    "verified": user.get("verified", False),
                    "engagement": total_engagement,
                    "created_at": tweet.get("created_at"),
                    "metrics": metrics,
                    "url": f"https://twitter.com/i/web/status/{tweet.get('id')}"
                })
        
        # 按互动量排序
        urgent_topics.sort(key=lambda x: x["engagement"], reverse=True)
        urgent_topics = urgent_topics[:count]
        
        if not urgent_topics:
            return f"# 🚨 紧急热点报告\n\n关于 '{query}' 的突发新闻暂未发现。\n"
        
        current_time = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        report = f"# 🚨 紧急热点报告 - {current_time}\n\n"
        report += f"**关键词**: {query}\n"
        report += f"**发现选题**: {len(urgent_topics)}个\n"
        report += f"**搜索范围**: 过去6小时\n\n"
        
        for i, topic in enumerate(urgent_topics, 1):
            report += f"### {i}. 突发: [{topic['title']}]({topic['url']})\n"
            report += f"**来源**: {topic['author']} ({topic['author_name']} {'✅' if topic['verified'] else ''})\n"
            metrics = topic['metrics']
            report += f"**互动**: ❤️ {metrics.get('like_count', 0):,} | 🔄 {metrics.get('retweet_count', 0):,} | 💬 {metrics.get('reply_count', 0):,}\n"
            
            # 时间计算
            tweet_time = datetime.fromisoformat(topic['created_at'].replace('Z', '+00:00'))
            minutes_ago = int((datetime.now(timezone.utc) - tweet_time).total_seconds() / 60)
            report += f"**发布时间**: {minutes_ago}分钟前\n\n"
            
            report += "**紧急处理建议**:\n"
            report += "- 立即跟进事件发展和后续报道\n"
            report += "- 分析事件对相关领域的影响\n"
            report += "- 寻找独特角度和深度解读机会\n"
            report += "- 准备快速响应内容方案\n\n"
            report += "---\n\n"
        
        report += "**行动提醒**: 突发事件发展迅速，建议持续关注1-2小时内的后续更新。\n\n"
        report += "---\n"
        report += f"*报告生成时间: {current_time}*\n"
        
        return report

def main():
    parser = argparse.ArgumentParser(description="紧急热点处理")
    parser.add_argument("--query", required=True, help="搜索关键词")
    parser.add_argument("--count", type=int, default=5, help="选题数量")
    parser.add_argument("--output", help="输出文件路径")
    
    args = parser.parse_args()
    
    # 从环境变量获取Bearer Token
    bearer_token = os.getenv("TWITTER_BEARER_TOKEN")
    if not bearer_token:
        print("错误: 请设置环境变量 TWITTER_BEARER_TOKEN")
        sys.exit(1)
    
    generator = UrgentTopicsGenerator(bearer_token)
    report = generator.generate_urgent_report(args.query, args.count)
    
    # 输出结果
    if args.output:
        with open(args.output, 'w', encoding='utf-8') as f:
            f.write(report)
        print(f"🚨 紧急热点报告已保存到: {args.output}")
    else:
        print(report)

if __name__ == "__main__":
    main()