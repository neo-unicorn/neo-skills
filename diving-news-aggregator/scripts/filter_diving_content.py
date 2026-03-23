#!/usr/bin/env python3
"""
AI 内容筛选器 - 潜水新闻智能筛选和摘要
使用 NVIDIA API 进行内容分析和总结
"""

import json
import os
import requests
import sys
from typing import List, Dict, Any
from datetime import datetime

# NVIDIA API 配置
NVIDIA_API_KEY = os.getenv('NVIDIA_API_KEY', '')
NVIDIA_API_URL = "https://integrate.api.nvidia.com/v1/chat/completions"

# AI 筛选提示词模板
FILTER_PROMPT = """
你是一个潜水领域专家，请分析以下新闻内容是否与潜水相关。

用户偏好: 重点关注旅行潜点、地理区域全球覆盖、语言中文为主

请按以下格式回复 (JSON格式):
{
    "is_diving_related": true/false,
    "relevance_score": 0-10 (相关性评分),
    "category": "装备技术/安全培训/旅行潜点/海洋生物/行业新闻/其他",
    "is_travel_related": true/false,  // 是否与旅行潜点相关
    "summary": "简短摘要 (50字以内)",
    "key_points": ["关键点1", "关键点2", "关键点3"],
    "chinese_summary": "中文摘要 (100字以内)"
}

旅行潜点相关内容包括: 潜水目的地、旅行攻略、潜点推荐、酒店住宿、交通信息、当地文化、最佳季节、装备租赁、潜水中心等

新闻内容:
标题: {title}
来源: {source}
内容: {content}

请只返回JSON格式的结果，不要其他文字。
"""

def analyze_with_ai(title: str, content: str, source: str) -> Dict[str, Any]:
    """使用 AI 分析潜水相关性"""
    if not NVIDIA_API_KEY:
        # 如果没有 API key，返回基础分析
        return {
            "is_diving_related": True,
            "relevance_score": 5,
            "category": "其他",
            "summary": "AI分析不可用",
            "key_points": [],
            "chinese_summary": "AI分析不可用"
        }
    
    prompt = FILTER_PROMPT.format(
        title=title,
        content=content[:2000],  # 限制内容长度
        source=source
    )
    
    try:
        response = requests.post(
            NVIDIA_API_URL,
            headers={
                "Authorization": f"Bearer {NVIDIA_API_KEY}",
                "Content-Type": "application/json"
            },
            json={
                "model": "meta/llama3-70b-instruct",
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.3,
                "max_tokens": 500
            },
            timeout=30
        )
        
        if response.status_code == 200:
            result = response.json()
            content_text = result['choices'][0]['message']['content']
            
            # 解析 JSON 结果
            try:
                analysis = json.loads(content_text)
                return analysis
            except json.JSONDecodeError:
                # 如果解析失败，返回默认值
                return {
                    "is_diving_related": False,
                    "relevance_score": 0,
                    "category": "其他",
                    "summary": "解析失败",
                    "key_points": [],
                    "chinese_summary": "解析失败"
                }
        else:
            sys.stderr.write(f"AI API Error: {response.status_code} - {response.text}\n")
            return {
                "is_diving_related": False,
                "relevance_score": 0,
                "category": "其他",
                "summary": "API错误",
                "key_points": [],
                "chinese_summary": "API错误"
            }
    
    except Exception as e:
        sys.stderr.write(f"AI Analysis Error: {e}\n")
        return {
            "is_diving_related": False,
            "relevance_score": 0,
            "category": "其他", 
            "summary": "分析错误",
            "key_points": [],
            "chinese_summary": "分析错误"
        }

def filter_diving_news(news_items: List[Dict[str, Any]], 
                      min_relevance_score: int = 3,
                      max_items: int = 20) -> List[Dict[str, Any]]:
    """
    筛选潜水相关新闻
    
    Args:
        news_items: 新闻列表
        min_relevance_score: 最低相关性评分
        max_items: 最大返回数量
    
    Returns:
        筛选并分析后的新闻列表
    """
    analyzed_items = []
    
    sys.stderr.write(f"开始 AI 分析 {len(news_items)} 条新闻...\n")
    
    for i, item in enumerate(news_items):
        title = item.get('title', '')
        content = item.get('content', '')
        source = item.get('source', '')
        
        # AI 分析
        analysis = analyze_with_ai(title, content, source)
        
        # 合并分析结果
        enhanced_item = item.copy()
        enhanced_item.update(analysis)
        enhanced_item['analysis_time'] = datetime.now().isoformat()
        
        # 根据相关性筛选
        if (analysis.get('is_diving_related', False) and 
            analysis.get('relevance_score', 0) >= min_relevance_score):
            analyzed_items.append(enhanced_item)
        
        # 进度显示
        if (i + 1) % 5 == 0:
            sys.stderr.write(f"已分析 {i + 1}/{len(news_items)} 条...\n")
    
    # 按相关性评分排序
    analyzed_items.sort(key=lambda x: x.get('relevance_score', 0), reverse=True)
    
    return analyzed_items[:max_items]

def categorize_news(news_items: List[Dict[str, Any]]) -> Dict[str, List[Dict[str, Any]]]:
    """按类别组织新闻，优先显示旅行潜点"""
    categories = {
        "🏖️ 旅行潜点": [],  # 优先类别
        "装备技术": [],
        "安全培训": [],
        "海洋生物": [],
        "行业新闻": [],
        "其他": []
    }
    
    # 创建旅行潜点子类别
    travel_subcategories = {
        "东南亚潜点": [],
        "加勒比海": [],
        "地中海": [],
        "亚太地区": [],
        "其他地区": []
    }
    
    for item in news_items:
        category = item.get('category', '其他')
        
        # 如果是旅行潜点相关，进一步细分地区
        if category == "旅行潜点" or item.get('is_travel_related', False):
            title = item.get('title', '').lower()
            content = item.get('chinese_summary', '').lower()
            
            # 地区识别
            if any(term in title + content for term in ['泰国', '菲律宾', '印尼', '马来西亚', '越南']):
                travel_subcategories["东南亚潜点"].append(item)
            elif any(term in title + content for term in ['加勒比', '古巴', '墨西哥', '伯利兹']):
                travel_subcategories["加勒比海"].append(item)
            elif any(term in title + content for term in ['地中海', '马尔代夫', '埃及', '希腊']):
                travel_subcategories["地中海"].append(item)
            elif any(term in title + content for term in ['澳洲', '大堡礁', '帕劳', '关岛']):
                travel_subcategories["亚太地区"].append(item)
            else:
                travel_subcategories["其他地区"].append(item)
                
            # 同时添加到主类别
            categories["🏖️ 旅行潜点"].append(item)
        else:
            # 其他类别
            if category not in categories:
                category = '其他'
            categories[category].append(item)
    
    # 将旅行潜点子类别添加到结果中
    for subcat, items in travel_subcategories.items():
        if items:
            categories[subcat] = items
    
    return categories

def generate_summary_report(categorized_news: Dict[str, List[Dict[str, Any]]]) -> str:
    """生成摘要报告"""
    total_count = sum(len(items) for items in categorized_news.values())
    
    report = f"""# 潜水新闻摘要报告 - {datetime.now().strftime('%Y-%m-%d')}

## 📊 统计信息
- 总新闻数: {total_count}
- 类别分布:
"""
    
    for category, items in categorized_news.items():
        if items:
            report += f"  - {category}: {len(items)} 条\n"
    
    report += "\n## 🔥 高相关性新闻\n"
    
    # 找出评分最高的新闻
    all_items = []
    for items in categorized_news.values():
        all_items.extend(items)
    
    top_items = sorted(all_items, key=lambda x: x.get('relevance_score', 0), reverse=True)[:5]
    
    for i, item in enumerate(top_items, 1):
        score = item.get('relevance_score', 0)
        summary = item.get('chinese_summary', '无摘要')
        source = item.get('source', '未知')
        title = item.get('title', '无标题')
        
        report += f"\n### {i}. {title}\n"
        report += f"- 来源: {source}\n"
        report += f"- 相关性: {score}/10\n"
        report += f"- 摘要: {summary}\n"
    
    return report

def main():
    """主函数"""
    if len(sys.argv) < 2:
        print("用法: python3 filter_diving_content.py <input_file> [output_file] [min_relevance_score]")
        sys.exit(1)
    
    input_file = sys.argv[1]
    output_file = sys.argv[2] if len(sys.argv) > 2 else None
    min_score = int(sys.argv[3]) if len(sys.argv) > 3 else 3
    
    try:
        # 读取新闻数据
        with open(input_file, 'r', encoding='utf-8') as f:
            news_items = json.load(f)
        
        # AI 筛选和分析
        filtered_news = filter_diving_news(news_items, min_score)
        
        # 按类别组织
        categorized_news = categorize_news(filtered_news)
        
        # 生成摘要报告
        summary_report = generate_summary_report(categorized_news)
        
        # 准备输出数据
        output_data = {
            "summary": summary_report,
            "statistics": {
                "total_count": len(filtered_news),
                "categories": {cat: len(items) for cat, items in categorized_news.items()}
            },
            "categories": categorized_news,
            "all_news": filtered_news
        }
        
        # 输出结果
        if output_file:
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(output_data, f, indent=2, ensure_ascii=False)
            print(f"已保存筛选结果到 {output_file}")
        else:
            print(json.dumps(output_data, indent=2, ensure_ascii=False))
        
        # 输出统计信息到 stderr
        sys.stderr.write(f"\n✅ 筛选完成:\n")
        sys.stderr.write(f"- 输入: {len(news_items)} 条新闻\n")
        sys.stderr.write(f"- 输出: {len(filtered_news)} 条潜水相关新闻\n")
        sys.stderr.write(f"- 相关性阈值: >= {min_score}\n")
    
    except Exception as e:
        sys.stderr.write(f"错误: {e}\n")
        sys.exit(1)

if __name__ == "__main__":
    main()