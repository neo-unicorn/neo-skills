#!/usr/bin/env python3
"""
邮件推送功能
支持SMTP发送潜水新闻报告
"""

import smtplib
import ssl
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email import encoders
import os
import json
from datetime import datetime
from typing import List, Dict, Any

class EmailNotifier:
    """邮件推送器"""
    
    def __init__(self, config_file: str = None):
        self.config = self.load_config(config_file)
    
    def load_config(self, config_file: str = None) -> Dict[str, str]:
        """加载邮件配置"""
        if config_file and os.path.exists(config_file):
            with open(config_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        
        # 默认配置（需要用户修改）
        return {
            "smtp_server": "smtp.gmail.com",
            "smtp_port": 587,
            "sender_email": os.getenv("EMAIL_SENDER", ""),
            "sender_password": os.getenv("EMAIL_PASSWORD", ""),
            "recipient_emails": os.getenv("EMAIL_RECIPIENTS", "").split(",") if os.getenv("EMAIL_RECIPIENTS") else []
        }
    
    def send_news_report(self, report_data: Dict[str, Any], 
                        html_file: str = None, 
                        md_file: str = None) -> bool:
        """发送潜水新闻报告"""
        
        if not self.config.get("sender_email") or not self.config.get("recipient_emails"):
            print("❌ 邮件配置不完整，跳过邮件推送")
            return False
        
        try:
            # 创建邮件
            message = MIMEMultipart("alternative")
            message["Subject"] = f"🌊 潜水日报 - {datetime.now().strftime('%Y年%m月%d日')}"
            message["From"] = self.config["sender_email"]
            message["To"] = ", ".join(self.config["recipient_emails"])
            
            # 生成邮件内容
            text_content = self.generate_text_email(report_data)
            html_content = self.generate_html_email(report_data)
            
            # 添加文本内容
            text_part = MIMEText(text_content, "plain", "utf-8")
            message.attach(text_part)
            
            # 添加HTML内容
            html_part = MIMEText(html_content, "html", "utf-8")
            message.attach(html_part)
            
            # 添加附件（可选）
            if html_file and os.path.exists(html_file):
                self.attach_file(message, html_file, "潜水日报.html")
            
            if md_file and os.path.exists(md_file):
                self.attach_file(message, md_file, "潜水日报.md")
            
            # 发送邮件
            context = ssl.create_default_context()
            with smtplib.SMTP(self.config["smtp_server"], self.config["smtp_port"]) as server:
                server.starttls(context=context)
                server.login(self.config["sender_email"], self.config["sender_password"])
                server.sendmail(
                    self.config["sender_email"], 
                    self.config["recipient_emails"], 
                    message.as_string()
                )
            
            print(f"✅ 邮件已发送至 {len(self.config['recipient_emails'])} 个收件人")
            return True
            
        except Exception as e:
            print(f"❌ 邮件发送失败: {e}")
            return False
    
    def generate_text_email(self, report_data: Dict[str, Any]) -> str:
        """生成纯文本邮件内容"""
        stats = report_data.get("statistics", {})
        categories = report_data.get("categories", {})
        
        content = f"""🌊 潜水日报 - {datetime.now().strftime('%Y年%m月%d日 %A')}

📊 今日统计:
• 总新闻数: {stats.get('total_count', 0)} 条
• 类别分布:"""
        
        for category, items in categories.items():
            if items:
                content += f"\n  • {category}: {len(items)} 条"
        
        content += "\n\n🔥 热门新闻:\n"
        
        # 获取前5条新闻
        all_items = []
        for items in categories.values():
            all_items.extend(items)
        
        top_items = sorted(all_items, key=lambda x: x.get('relevance_score', 0), reverse=True)[:5]
        
        for i, item in enumerate(top_items, 1):
            title = item.get('title', '无标题')
            source = item.get('source', '未知')
            score = item.get('relevance_score', 0)
            summary = item.get('chinese_summary', '无摘要')
            
            content += f"\n{i}. {title}"
            content += f"\n   📰 {source} | ⭐ {score}/10"
            content += f"\n   📝 {summary}\n"
        
        content += f"""
🏖️ 旅行潜点推荐:
"""
        
        # 旅行潜点特别推荐
        travel_items = categories.get("🏖️ 旅行潜点", [])
        if travel_items:
            for item in travel_items[:3]:
                title = item.get('title', '')
                summary = item.get('chinese_summary', '')
                content += f"• {title}: {summary}\n"
        
        content += f"""
---
🤖 本邮件由潜水新闻聚合器自动生成
📧 如有问题或建议，请回复邮件
⏰ 发送时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
"""
        
        return content
    
    def generate_html_email(self, report_data: Dict[str, Any]) -> str:
        """生成HTML邮件内容"""
        stats = report_data.get("statistics", {})
        categories = report_data.get("categories", {})
        
        html = f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>🌊 潜水日报 - {datetime.now().strftime('%Y年%m月%d日')}</title>
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #333; }}
        .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; }}
        .stats {{ background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0; }}
        .category {{ margin: 20px 0; }}
        .category-title {{ color: #667eea; font-size: 18px; font-weight: bold; margin-bottom: 10px; }}
        .news-item {{ background: white; padding: 15px; margin: 10px 0; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }}
        .news-title {{ font-weight: bold; color: #2c3e50; }}
        .news-meta {{ color: #666; font-size: 14px; margin: 5px 0; }}
        .news-summary {{ color: #333; }}
        .footer {{ text-align: center; color: #666; margin-top: 30px; font-size: 14px; }}
    </style>
</head>
<body>
    <div class="header">
        <h1>🌊 潜水日报</h1>
        <p>{datetime.now().strftime('%Y年%m月%d日 %A')}</p>
    </div>
    
    <div class="stats">
        <h3>📊 今日统计</h3>
        <p>总新闻数: {stats.get('total_count', 0)} 条</p>
        <p>类别分布:</p>
"""
        
        for category, items in categories.items():
            if items:
                html += f"        <span style='margin: 0 10px;'>{category}: {len(items)} 条</span>\n"
        
        html += "    </div>\n"
        
        # 旅行潜点优先显示
        travel_items = categories.get("🏖️ 旅行潜点", [])
        if travel_items:
            html += """
    <div class="category">
        <div class="category-title">🏖️ 旅行潜点推荐</div>
"""
            for item in travel_items[:3]:
                title = item.get('title', '')
                summary = item.get('chinese_summary', '')
                source = item.get('source', '')
                score = item.get('relevance_score', 0)
                
                html += f"""
        <div class="news-item">
            <div class="news-title">{title}</div>
            <div class="news-meta">📰 {source} | ⭐ {score}/10</div>
            <div class="news-summary">{summary}</div>
        </div>
"""
            html += "    </div>\n"
        
        # 其他类别
        for category, items in categories.items():
            if category == "🏖️ 旅行潜点" or not items:
                continue
                
            html += f"""
    <div class="category">
        <div class="category-title">{category}</div>
"""
            for item in items[:2]:  # 每个类别最多显示2条
                title = item.get('title', '')
                summary = item.get('chinese_summary', '')
                source = item.get('source', '')
                score = item.get('relevance_score', 0)
                
                html += f"""
        <div class="news-item">
            <div class="news-title">{title}</div>
            <div class="news-meta">📰 {source} | ⭐ {score}/10</div>
            <div class="news-summary">{summary}</div>
        </div>
"""
            html += "    </div>\n"
        
        html += f"""
    <div class="footer">
        <p>🤖 本邮件由潜水新闻聚合器自动生成</p>
        <p>📧 如有问题或建议，请回复邮件</p>
        <p>⏰ 发送时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
    </div>
</body>
</html>
"""
        
        return html
    
    def attach_file(self, message: MIMEMultipart, file_path: str, display_name: str):
        """添加附件"""
        try:
            with open(file_path, "rb") as attachment:
                part = MIMEBase("application", "octet-stream")
                part.set_payload(attachment.read())
            
            encoders.encode_base64(part)
            part.add_header(
                "Content-Disposition",
                f"attachment; filename= {display_name}"
            )
            message.attach(part)
        except Exception as e:
            print(f"⚠️ 附件添加失败: {e}")
    
    def create_config_template(self, config_file: str = "email_config.json"):
        """创建邮件配置模板"""
        template = {
            "smtp_server": "smtp.gmail.com",
            "smtp_port": 587,
            "sender_email": "your_email@gmail.com",
            "sender_password": "your_app_password",
            "recipient_emails": [
                "recipient1@example.com",
                "recipient2@example.com"
            ],
            "notes": [
                "Gmail需要使用应用专用密码，不是登录密码",
                "在Google账户设置中生成应用专用密码",
                "recipient_emails支持多个收件人"
            ]
        }
        
        with open(config_file, 'w', encoding='utf-8') as f:
            json.dump(template, f, indent=2, ensure_ascii=False)
        
        print(f"📝 邮件配置模板已创建: {config_file}")
        print("⚠️ 请修改配置文件中的邮箱和密码信息")

def main():
    """测试邮件功能"""
    import sys
    
    if len(sys.argv) < 2:
        print("用法: python3 email_notifier.py <report_json_file> [html_file] [md_file]")
        print("或: python3 email_notifier.py --create-config")
        sys.exit(1)
    
    if sys.argv[1] == "--create-config":
        notifier = EmailNotifier()
        notifier.create_config_template()
        return
    
    # 发送测试邮件
    report_file = sys.argv[1]
    html_file = sys.argv[2] if len(sys.argv) > 2 else None
    md_file = sys.argv[3] if len(sys.argv) > 3 else None
    
    try:
        with open(report_file, 'r', encoding='utf-8') as f:
            report_data = json.load(f)
        
        notifier = EmailNotifier()
        success = notifier.send_news_report(report_data, html_file, md_file)
        
        if success:
            print("✅ 邮件发送成功")
        else:
            print("❌ 邮件发送失败")
            
    except Exception as e:
        print(f"❌ 错误: {e}")

if __name__ == "__main__":
    main()