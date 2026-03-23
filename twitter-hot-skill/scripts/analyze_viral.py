#!/usr/bin/env python3
"""
分析Twitter爆文和病毒式内容
"""

import os
import json
import requests
import argparse
from datetime import datetime, timezone, timedelta
import sys
import re

class ViralTweetAnalyzer:
    def __init__(self, bearer_token):
        self.bearer_token = bearer_token
        self.base_url = "https://api.twitter.com/2"
        
    def search_tweets(self, query, max_results=100, sort_by="relevancy"):
        """
        搜索推文
        """
        url = f"{self.base_url}/tweets/search/recent"
        headers = {
            "Authorization": f"Bearer {self.bearer_token}",
            "Content-Type": "application/json"
        }
        params = {
            "query": query,
            "max_results": min(max_results, 100),
            "sort_order": sort_by,
            "tweet.fields": "public_metrics,created_at,author_id,lang,context_annotations",
            "expansions": "author_id,attachments.media_keys",
            "user.fields": "public_metrics,verified,description"
        }
        
        try:
            response = requests.get(url, headers=headers, params=params)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            print(f"搜索推文失败: {e}")
            return {"data": [], "meta": {}}
    
    def calculate_viral_score(self, tweet_metrics, author_metrics=None, hours_ago=1):
        """
        计算推文的病毒传播分数
        """
        likes = tweet_metrics.get("like_count", 0)
        retweets = tweet_metrics.get("retweet_count", 0)
        replies = tweet_metrics.get("reply_count", 0)
        
        # 基础互动分数
        engagement_score = likes + (retweets * 2) + (replies * 1.5)
        
        # 转发率权重
        if author_metrics and author_metrics.get("followers_count", 0) > 0:
            followers = author_metrics.get("followers_count", 1)
            retweet_rate = retweets / followers
            engagement_score += retweet_rate * 1000
        
        # 时间衰减因子
        time_factor = max(0.1, 1.0 / (hours_ago + 1))
        
        return round(engagement_score * time_factor, 2)
    
    def identify_viral_tweets(self, query, min_engagement=1000, max_results=50):
        """
        识别病毒式传播的推文
        """
        print(f"正在搜索关于 '{query}' 的推文...")
        search_result = self.search_tweets(query, max_results, "relevancy")
        
        viral_tweets = []
        
        if "data" not in search_result:
            print("未找到相关推文")
            return viral_tweets
        
        tweets = search_result["data"]
        users = {user.get("id"): user for user in search_result.get("includes", {}).get("users", [])}
        
        for tweet in tweets:
            metrics = tweet.get("public_metrics", {})
            author_id = tweet.get("author_id")
            author_metrics = users.get(author_id, {}).get("public_metrics", {}) if author_id in users else {}
            
            # 计算发布时间差
            created_at = datetime.fromisoformat(tweet.get("created_at").replace('Z', '+00:00'))
            now = datetime.now(timezone.utc)
            hours_ago = (now - created_at).total_seconds() / 3600
            
            # 计算病毒分数
            viral_score = self.calculate_viral_score(metrics, author_metrics, hours_ago)
            
            # 判断是否为爆文
            total_engagement = metrics.get("like_count", 0) + metrics.get("retweet_count", 0) + metrics.get("reply_count", 0)
            
            if total_engagement >= min_engagement and viral_score > 500:
                viral_tweets.append({
                    "id": tweet.get("id"),
                    "text": tweet.get("text", ""),
                    "author": users.get(author_id, {}).get("username", "unknown"),
                    "author_name": users.get(author_id, {}).get("name", "Unknown"),
                    "author_followers": author_metrics.get("followers_count", 0),
                    "verified": users.get(author_id, {}).get("verified", False),
                    "created_at": tweet.get("created_at"),
                    "hours_ago": round(hours_ago, 1),
                    "metrics": metrics,
                    "viral_score": viral_score,
                    "total_engagement": total_engagement,
                    "lang": tweet.get("lang", "unknown")
                })
        
        # 按病毒分数排序
        viral_tweets.sort(key=lambda x: x["viral_score"], reverse=True)
        return viral_tweets
    
    def generate_report(self, viral_tweets, query):
        """
        生成爆文分析报告
        """
        if not viral_tweets:
            return f"未找到关于 '{query}' 的爆文内容。"
        
        report = f"# 📈 Twitter爆文分析报告\n\n"
        report += f"**关键词**: {query}\n"
        report += f"**生成时间**: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n"
        report += f"**发现爆文数量**: {len(viral_tweets)}\n\n"
        
        report += "## 🏆 TOP 10 爆文\n\n"
        
        for i, tweet in enumerate(viral_tweets[:10], 1):
            report += f"### {i}. @{tweet['author']}\n\n"
            report += f"**内容**: {tweet['text'][:200]}{'...' if len(tweet['text']) > 200 else ''}\n\n"
            report += f"**作者**: {tweet['author_name']} "
            if tweet['verified']:
                report += "✅ "
            report += f"(粉丝: {tweet['author_followers']:,})\n\n"
            
            metrics = tweet['metrics']
            report += f"**数据**: ❤️ {metrics['like_count']:,} | 🔄 {metrics['retweet_count']:,} | 💬 {metrics['reply_count']:,}\n\n"
            report += f"**病毒分数**: {tweet['viral_score']:.1f}/1000\n"
            report += f"**发布时间**: {tweet['hours_ago']}小时前\n\n"
            report += f"**推文链接**: https://twitter.com/i/web/status/{tweet['id']}\n\n"
            report += "---\n\n"
        
        return report

def main():
    parser = argparse.ArgumentParser(description="分析Twitter病毒式传播内容")
    parser.add_argument("--query", required=True, help="搜索关键词")
    parser.add_argument("--min-engagement", type=int, default=1000, help="最小互动数阈值")
    parser.add_argument("--limit", type=int, default=50, help="搜索结果数量限制")
    parser.add_argument("--output", help="输出报告文件路径")
    
    args = parser.parse_args()
    
    # 从环境变量获取Bearer Token
    bearer_token = os.getenv("TWITTER_BEARER_TOKEN")
    if not bearer_token:
        print("错误: 请设置环境变量 TWITTER_BEARER_TOKEN")
        sys.exit(1)
    
    analyzer = ViralTweetAnalyzer(bearer_token)
    viral_tweets = analyzer.identify_viral_tweets(args.query, args.min_engagement, args.limit)
    
    # 生成报告
    report = analyzer.generate_report(viral_tweets, args.query)
    
    # 输出结果
    if args.output:
        with open(args.output, 'w', encoding='utf-8') as f:
            f.write(report)
        print(f"爆文分析报告已保存到: {args.output}")
    else:
        print(report)

if __name__ == "__main__":
    main()