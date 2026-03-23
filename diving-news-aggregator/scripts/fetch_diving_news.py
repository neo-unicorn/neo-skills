#!/usr/bin/env python3
"""
Diving News Aggregator - 潜水领域新闻自动推送
基于 news-aggregator-skill 扩展，专门抓取潜水相关新闻
"""

import argparse
import json
import requests
from bs4 import BeautifulSoup
import sys
import time
import re
import concurrent.futures
from datetime import datetime
import feedparser
import os

# Headers for scraping to avoid basic bot detection
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}

# 潜水相关关键词
DIVING_KEYWORDS = [
    'scuba', 'diving', 'dive', 'diver', 'underwater', 'wetsuit', 'drysuit',
    'regulator', 'bcd', 'dive computer', 'nitrox', 'trimix', 'rebreather',
    'decompression', 'hyperbaric', 'dcs', 'decompression sickness',
    'padi', 'ssi', 'naui', 'dive certification', 'dive safety',
    'wreck diving', 'cave diving', 'reef', 'marine life', 'shark', 'whale',
    'coral', 'underwater photography', 'freediving', 'apnea',
    '潜水', '潜水员', '水肺', '潜水装备', '潜水服', '潜水电脑',
    '高氧', '技术潜水', '循环呼吸器', '减压', '潜水安全',
    '沉船', '洞潜', '珊瑚礁', '海洋生物', '鲨鱼', '水下摄影',
    '自由潜水'
]

def filter_diving_items(items, keyword=None):
    """过滤潜水相关内容"""
    if not keyword:
        # 使用默认潜水关键词
        keywords = DIVING_KEYWORDS
    else:
        keywords = [k.strip() for k in keyword.split(',') if k.strip()]
    
    pattern = '|'.join([r'\b' + re.escape(k) + r'\b' for k in keywords])
    regex = r'(?i)(' + pattern + r')'
    
    filtered_items = []
    for item in items:
        # 检查标题和内容
        text_to_check = item.get('title', '') + ' ' + item.get('content', '')
        if re.search(regex, text_to_check):
            filtered_items.append(item)
    
    return filtered_items

def fetch_url_content(url):
    """获取URL内容并提取段落文本，限制3000字符"""
    if not url or not url.startswith('http'):
        return ""
    try:
        response = requests.get(url, headers=HEADERS, timeout=5)
        response.raise_for_status()
        soup = BeautifulSoup(response.content, 'html.parser')
        # 移除脚本和样式元素
        for script in soup(["script", "style", "nav", "footer", "header"]):
            script.extract()
        # 获取文本
        text = soup.get_text(separator=' ', strip=True)
        # 简单清理
        lines = (line.strip() for line in text.splitlines())
        chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
        text = ' '.join(chunk for chunk in chunks if chunk)
        return text[:3000]
    except Exception:
        return ""

def enrich_items_with_content(items, max_workers=10):
    """为新闻项添加详细内容"""
    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as executor:
        future_to_item = {executor.submit(fetch_url_content, item['url']): item for item in items}
        for future in concurrent.futures.as_completed(future_to_item):
            item = future_to_item[future]
            try:
                content = future.result()
                if content:
                    item['content'] = content
            except Exception:
                item['content'] = ""
    return items

# --- 潜水专业新闻源 ---

def fetch_scubaboard(limit=5):
    """抓取 ScubaBoard 论坛热点"""
    try:
        url = "https://www.scubaboard.com/"
        response = requests.get(url, headers=HEADERS, timeout=10)
        soup = BeautifulSoup(response.text, 'html.parser')
        items = []
        
        # ScubaBoard 的最新话题
        for topic in soup.select('.topic-list .topic-item')[:limit]:
            try:
                title_elem = topic.select_one('.title a')
                if not title_elem: continue
                
                title = title_elem.get_text(strip=True)
                link = "https://www.scubaboard.com" + title_elem.get('href', '')
                
                # 获取回复数作为热度
                replies_elem = topic.select_one('.replies')
                replies = replies_elem.get_text(strip=True) if replies_elem else ""
                
                # 获取时间
                time_elem = topic.select_one('.date')
                time_str = time_elem.get_text(strip=True) if time_elem else ""
                
                items.append({
                    "source": "ScubaBoard",
                    "title": title,
                    "url": link,
                    "heat": f"{replies} replies",
                    "time": time_str
                })
            except Exception:
                continue
        
        return filter_diving_items(items)[:limit]
    except Exception:
        return []

def fetch_deeperblue(limit=5):
    """抓取 DeeperBlue 新闻"""
    try:
        # 使用 RSS feed
        feed_url = "https://www.deeperblue.com/feed/"
        feed = feedparser.parse(feed_url)
        items = []
        
        for entry in feed.entries[:limit]:
            items.append({
                "source": "DeeperBlue",
                "title": entry.title,
                "url": entry.link,
                "time": entry.get('published', ''),
                "heat": "Latest"
            })
        
        return filter_diving_items(items)[:limit]
    except Exception:
        return []

def fetch_padi_blog(limit=5):
    """抓取 PADI 博客"""
    try:
        # 使用 RSS feed
        feed_url = "https://blog.padi.com/feed/"
        feed = feedparser.parse(feed_url)
        items = []
        
        for entry in feed.entries[:limit]:
            items.append({
                "source": "PADI Blog",
                "title": entry.title,
                "url": entry.link,
                "time": entry.get('published', ''),
                "heat": "Official"
            })
        
        return filter_diving_items(items)[:limit]
    except Exception:
        return []

def fetch_sportdiver(limit=5):
    """抓取 Sport Diver 杂志"""
    try:
        url = "https://www.sportdiver.com/"
        response = requests.get(url, headers=HEADERS, timeout=10)
        soup = BeautifulSoup(response.text, 'html.parser')
        items = []
        
        for article in soup.select('.article-item')[:limit]:
            try:
                title_elem = article.select_one('.title a')
                if not title_elem: continue
                
                title = title_elem.get_text(strip=True)
                link = title_elem.get('href', '')
                if not link.startswith('http'):
                    link = "https://www.sportdiver.com" + link
                
                # 获取摘要
                summary_elem = article.select_one('.summary')
                summary = summary_elem.get_text(strip=True) if summary_elem else ""
                
                items.append({
                    "source": "Sport Diver",
                    "title": title,
                    "url": link,
                    "time": "Latest",
                    "heat": "Magazine"
                })
            except Exception:
                continue
        
        return filter_diving_items(items)[:limit]
    except Exception:
        return []

def fetch_dan_news(limit=5):
    """抓取 DAN (Divers Alert Network) 新闻"""
    try:
        url = "https://www.diversalertnetwork.org/news/"
        response = requests.get(url, headers=HEADERS, timeout=10)
        soup = BeautifulSoup(response.text, 'html.parser')
        items = []
        
        for article in soup.select('.news-item')[:limit]:
            try:
                title_elem = article.select_one('.title a')
                if not title_elem: continue
                
                title = title_elem.get_text(strip=True)
                link = "https://www.diversalertnetwork.org" + title_elem.get('href', '')
                
                # 获取时间
                time_elem = article.select_one('.date')
                time_str = time_elem.get_text(strip=True) if time_elem else ""
                
                items.append({
                    "source": "DAN",
                    "title": title,
                    "url": link,
                    "time": time_str,
                    "heat": "Safety"
                })
            except Exception:
                continue
        
        return filter_diving_items(items)[:limit]
    except Exception:
        return []

def fetch_reddit_diving(limit=5):
    """抓取 Reddit 潜水相关子版块"""
    subreddits = ['scuba', 'diving', 'freediving', 'underwaterphotography']
    items = []
    
    for subreddit in subreddits:
        try:
            url = f"https://www.reddit.com/r/{subreddit}/hot.json?limit={limit//len(subreddits)+1}"
            response = requests.get(url, headers=HEADERS, timeout=10)
            data = response.json()
            
            for post in data['data']['children']:
                post_data = post['data']
                title = post_data['title']
                url = f"https://reddit.com{post_data['permalink']}"
                score = post_data['score']
                comments = post_data['num_comments']
                time_str = datetime.fromtimestamp(post_data['created_utc']).strftime('%H:%M')
                
                items.append({
                    "source": f"Reddit r/{subreddit}",
                    "title": title,
                    "url": url,
                    "heat": f"⭐ {score} 💬 {comments}",
                    "time": time_str
                })
        except Exception:
            continue
    
    return filter_diving_items(items)[:limit]

def fetch_generic_diving_sources(limit=5):
    """抓取通用新闻源中的潜水相关内容"""
    # 导入 news-aggregator 的函数
    news_aggregator_path = os.path.join(os.path.dirname(__file__), '../../news-aggregator-skill/scripts')
    if os.path.exists(news_aggregator_path):
        sys.path.append(news_aggregator_path)
        try:
            from fetch_news import fetch_hackernews, fetch_github, fetch_producthunt
            
            items = []
            # 从 Hacker News 抓取
            hn_items = fetch_hackernews(limit, 'scuba,diving,dive,underwater')
            items.extend(hn_items)
            
            # 从 GitHub Trending 抓取
            gh_items = fetch_github(limit, 'scuba,diving,dive,underwater,marine')
            items.extend(gh_items)
            
            # 从 Product Hunt 抓取
            ph_items = fetch_producthunt(limit, 'scuba,diving,dive,underwater')
            items.extend(ph_items)
            
            return items[:limit]
        except Exception:
            pass
    
    return []

def main():
    parser = argparse.ArgumentParser(description="潜水新闻聚合器")
    
    sources_map = {
        'scubaboard': fetch_scubaboard,
        'deeperblue': fetch_deeperblue,
        'padi': fetch_padi_blog,
        'sportdiver': fetch_sportdiver,
        'dan': fetch_dan_news,
        'reddit': fetch_reddit_diving,
        'generic': fetch_generic_diving_sources,
        'all': None  # 特殊处理
    }
    
    parser.add_argument('--source', default='all', help='新闻源 (逗号分隔)')
    parser.add_argument('--limit', type=int, default=10, help='每个源的限制数量')
    parser.add_argument('--keyword', help='额外关键词过滤 (逗号分隔)')
    parser.add_argument('--deep', action='store_true', help='获取文章详细内容')
    parser.add_argument('--output', help='输出文件路径 (JSON)')
    
    args = parser.parse_args()
    
    # 确定要运行的源
    to_run = []
    if args.source == 'all':
        to_run = [func for name, func in sources_map.items() if func is not None]
    else:
        requested_sources = [s.strip() for s in args.source.split(',')]
        for s in requested_sources:
            if s in sources_map and sources_map[s] is not None:
                to_run.append(sources_map[s])
    
    # 抓取新闻
    results = []
    for func in to_run:
        try:
            results.extend(func(args.limit))
        except Exception as e:
            sys.stderr.write(f"Error fetching from {func.__name__}: {e}\n")
            continue
    
    # 如果指定了额外关键词，再次过滤
    if args.keyword:
        results = filter_diving_items(results, args.keyword)
    
    # 按热度/时间排序
    results.sort(key=lambda x: x.get('heat', ''), reverse=True)
    
    # 获取详细内容
    if args.deep and results:
        sys.stderr.write(f"正在获取 {len(results)} 条新闻的详细内容...\n")
        results = enrich_items_with_content(results)
    
    # 输出
    if args.output:
        with open(args.output, 'w', encoding='utf-8') as f:
            json.dump(results, f, indent=2, ensure_ascii=False)
        print(f"已保存 {len(results)} 条新闻到 {args.output}")
    else:
        print(json.dumps(results, indent=2, ensure_ascii=False))

if __name__ == "__main__":
    main()