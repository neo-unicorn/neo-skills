#!/usr/bin/env python3
"""
潜水新闻报告生成器
生成格式化的潜水新闻日报
"""

import json
import os
from datetime import datetime
from typing import Dict, List, Any
import markdown2

class DivingNewsReporter:
    """潜水新闻报告生成器"""
    
    def __init__(self):
        self.report_date = datetime.now()
    
    def generate_star_rating(self, relevance_score: int) -> str:
        """生成星级评分"""
        stars = min(5, max(1, relevance_score // 2))  # 将0-10分转换为1-5星
        return "⭐" * stars
    
    def format_time(self, time_str: str) -> str:
        """格式化时间显示"""
        if not time_str or time_str == "Latest" or time_str == "Today":
            return "最新"
        return time_str
    
    def generate_html_report(self, categorized_news: Dict[str, List[Dict[str, Any]]]) -> str:
        """生成HTML格式报告"""
        total_count = sum(len(items) for items in categorized_news.values())
        
        html_template = f"""
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>潜水日报 - {self.report_date.strftime('%Y-%m-%d')}</title>
    <style>
        body {{
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f5f5f5;
        }}
        .header {{
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            border-radius: 10px;
            margin-bottom: 20px;
            text-align: center;
        }}
        .stats {{
            display: flex;
            justify-content: space-around;
            background: white;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 20px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }}
        .category-section {{
            background: white;
            margin-bottom: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }}
        .category-header {{
            padding: 15px 20px;
            border-bottom: 2px solid #eee;
            font-size: 18px;
            font-weight: bold;
        }}
        .news-item {{
            padding: 20px;
            border-bottom: 1px solid #eee;
        }}
        .news-item:last-child {{
            border-bottom: none;
        }}
        .news-title {{
            font-size: 16px;
            font-weight: bold;
            margin-bottom: 8px;
        }}
        .news-title a {{
            color: #2c3e50;
            text-decoration: none;
        }}
        .news-title a:hover {{
            color: #3498db;
        }}
        .news-meta {{
            font-size: 14px;
            color: #666;
            margin-bottom: 10px;
        }}
        .news-summary {{
            font-size: 14px;
            line-height: 1.5;
            color: #333;
        }}
        .relevance-score {{
            display: inline-block;
            margin-left: 10px;
        }}
        .footer {{
            text-align: center;
            padding: 20px;
            color: #666;
            font-size: 14px;
        }}
    </style>
</head>
<body>
    <div class="header">
        <h1>🌊 潜水日报</h1>
        <p>{self.report_date.strftime('%Y年%m月%d日 %A')}</p>
    </div>
    
    <div class="stats">
        <div>
            <h3>📊 总新闻数</h3>
            <p>{total_count} 条</p>
        </div>
        <div>
            <h3>📈 类别分布</h3>
            <p>{len([cat for cat, items in categorized_news.items() if items])} 个类别</p>
        </div>
        <div>
            <h3>⏰ 更新时间</h3>
            <p>{self.report_date.strftime('%H:%M')}</p>
        </div>
    </div>
"""

        category_icons = {
            "装备技术": "🔧",
            "安全培训": "⚠️", 
            "旅行潜点": "🏖️",
            "海洋生物": "🐠",
            "行业新闻": "📰",
            "其他": "📋"
        }

        for category, items in categorized_news.items():
            if not items:
                continue
                
            icon = category_icons.get(category, "📋")
            html_template += f"""
    <div class="category-section">
        <div class="category-header">
            {icon} {category} ({len(items)} 条)
        </div>
"""
            
            for item in items:
                title = item.get('title', '无标题')
                url = item.get('url', '')
                source = item.get('source', '未知')
                time_str = self.format_time(item.get('time', ''))
                relevance_score = item.get('relevance_score', 0)
                chinese_summary = item.get('chinese_summary', '')
                key_points = item.get('key_points', [])
                
                stars = self.generate_star_rating(relevance_score)
                
                html_template += f"""
        <div class="news-item">
            <div class="news-title">
                <a href="{url}" target="_blank">{title}</a>
                <span class="relevance-score">{stars} ({relevance_score}/10)</span>
            </div>
            <div class="news-meta">
                📰 {source} | ⏰ {time_str}
            </div>
            <div class="news-summary">
                <p>{chinese_summary}</p>
"""
                
                if key_points:
                    html_template += "<ul>"
                    for point in key_points[:3]:  # 最多显示3个要点
                        html_template += f"<li>{point}</li>"
                    html_template += "</ul>"
                
                html_template += """
            </div>
        </div>
"""
            
            html_template += """
    </div>
"""

        html_template += f"""
    <div class="footer">
        <p>🤖 本报告由潜水新闻聚合器自动生成 | 数据更新时间: {self.report_date.strftime('%Y-%m-%d %H:%M:%S')}</p>
    </div>
</body>
</html>
"""

        return html_template
    
    def generate_markdown_report(self, categorized_news: Dict[str, List[Dict[str, Any]]]) -> str:
        """生成Markdown格式报告"""
        total_count = sum(len(items) for items in categorized_news.values())
        
        report = f"""# 🌊 潜水日报 - {self.report_date.strftime('%Y-%m-%d')}

> 📅 {self.report_date.strftime('%Y年%m月%d日 %A')} | 🕐 更新时间: {self.report_date.strftime('%H:%M')}

## 📊 今日统计

- **总新闻数**: {total_count} 条
- **类别分布**: 
"""
        
        category_icons = {
            "装备技术": "🔧",
            "安全培训": "⚠️", 
            "旅行潜点": "🏖️",
            "海洋生物": "🐠",
            "行业新闻": "📰",
            "其他": "📋"
        }

        for category, items in categorized_news.items():
            if items:
                icon = category_icons.get(category, "📋")
                report += f"  - {icon} {category}: {len(items)} 条\n"

        report += "\n---\n\n"

        for category, items in categorized_news.items():
            if not items:
                continue
                
            icon = category_icons.get(category, "📋")
            report += f"## {icon} {category} ({len(items)} 条)\n\n"
            
            for i, item in enumerate(items, 1):
                title = item.get('title', '无标题')
                url = item.get('url', '')
                source = item.get('source', '未知')
                time_str = self.format_time(item.get('time', ''))
                relevance_score = item.get('relevance_score', 0)
                chinese_summary = item.get('chinese_summary', '')
                key_points = item.get('key_points', [])
                
                stars = self.generate_star_rating(relevance_score)
                
                report += f"### {i}. [{title}]({url})\n\n"
                report += f"**来源**: {source} | **时间**: {time_str} | **相关性**: {stars} ({relevance_score}/10)\n\n"
                report += f"**摘要**: {chinese_summary}\n\n"
                
                if key_points:
                    report += "**要点**:\n"
                    for point in key_points[:3]:  # 最多显示3个要点
                        report += f"- {point}\n"
                    report += "\n"
                
                report += "---\n\n"

        report += f"""
## 🔗 快速链接

- [ScubaBoard](https://www.scubaboard.com/)
- [DeeperBlue](https://www.deeperblue.com/)
- [PADI Blog](https://blog.padi.com/)
- [Sport Diver](https://www.sportdiver.com/)
- [DAN](https://www.diversalertnetwork.org/)

---

> 🤖 本报告由潜水新闻聚合器自动生成  
> 📧 如有问题或建议，请反馈至开发团队  
> ⏰ 数据更新时间: {self.report_date.strftime('%Y-%m-%d %H:%M:%S')}
"""

        return report
    
    def save_report(self, categorized_news: Dict[str, List[Dict[str, Any]]], 
                   output_dir: str = "reports") -> Dict[str, str]:
        """保存报告到文件"""
        os.makedirs(output_dir, exist_ok=True)
        
        # 生成文件名
        date_str = self.report_date.strftime('%Y%m%d')
        timestamp = self.report_date.strftime('%H%M%S')
        
        # HTML 报告
        html_content = self.generate_html_report(categorized_news)
        html_file = os.path.join(output_dir, f"diving_news_{date_str}_{timestamp}.html")
        
        with open(html_file, 'w', encoding='utf-8') as f:
            f.write(html_content)
        
        # Markdown 报告
        md_content = self.generate_markdown_report(categorized_news)
        md_file = os.path.join(output_dir, f"diving_news_{date_str}_{timestamp}.md")
        
        with open(md_file, 'w', encoding='utf-8') as f:
            f.write(md_content)
        
        # JSON 数据（用于调试）
        json_file = os.path.join(output_dir, f"diving_news_{date_str}_{timestamp}.json")
        with open(json_file, 'w', encoding='utf-8') as f:
            json.dump(categorized_news, f, indent=2, ensure_ascii=False)
        
        return {
            "html": html_file,
            "markdown": md_file,
            "json": json_file
        }

def main():
    """主函数"""
    import sys
    
    if len(sys.argv) < 2:
        print("用法: python3 generate_diving_report.py <input_file> [output_dir]")
        sys.exit(1)
    
    input_file = sys.argv[1]
    output_dir = sys.argv[2] if len(sys.argv) > 2 else "reports"
    
    try:
        # 读取分类后的新闻数据
        with open(input_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        # 提取分类数据
        if 'categories' in data:
            categorized_news = data['categories']
        else:
            categorized_news = data
        
        # 生成报告
        reporter = DivingNewsReporter()
        saved_files = reporter.save_report(categorized_news, output_dir)
        
        print("📊 报告生成完成:")
        for format_type, file_path in saved_files.items():
            print(f"  - {format_type.upper()}: {file_path}")
        
        # 统计信息
        total_count = sum(len(items) for items in categorized_news.values())
        print(f"\n📈 本期统计: {total_count} 条潜水相关新闻")
        
    except Exception as e:
        print(f"❌ 错误: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()