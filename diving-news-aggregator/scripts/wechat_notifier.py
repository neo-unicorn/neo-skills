#!/usr/bin/env python3
"""
微信推送功能
支持企业微信、个人微信、微信公众号推送
"""

import requests
import json
import os
from datetime import datetime
from typing import Dict, Any

class WeChatNotifier:
    """微信推送器"""
    
    def __init__(self, config_file: str = None):
        self.config = self.load_config(config_file)
    
    def load_config(self, config_file: str = None) -> Dict[str, str]:
        """加载微信配置"""
        if config_file and os.path.exists(config_file):
            with open(config_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        
        # 默认配置
        return {
            "enterprise_wechat": {
                "enabled": False,
                "webhook_url": "",
                "mentioned_list": ["@all"]
            },
            "personal_wechat": {
                "enabled": False,
                "server酱_key": ""
            },
            "wechat_public": {
                "enabled": False,
                "app_id": "",
                "app_secret": "",
                "template_id": "",
                "openid": ""
            }
        }
    
    def send_enterprise_wechat(self, report_data: Dict[str, Any]) -> bool:
        """企业微信推送"""
        config = self.config.get("enterprise_wechat", {})
        if not config.get("enabled") or not config.get("webhook_url"):
            return False
        
        try:
            stats = report_data.get("statistics", {})
            total_count = stats.get("total_count", 0)
            
            # 构建消息内容
            content = f"""🌊 潜水日报 - {datetime.now().strftime('%Y年%m月%d日')}

📊 今日统计:
• 总新闻数: {total_count} 条

🏖️ 旅行潜点推荐:
"""
            
            # 添加旅行潜点新闻
            categories = report_data.get("categories", {})
            travel_items = categories.get("🏖️ 旅行潜点", [])
            
            if travel_items:
                for item in travel_items[:3]:
                    title = item.get('title', '')
                    summary = item.get('chinese_summary', '')
                    content += f"• {title}\n  {summary}\n"
            
            content += f"\n🤖 由潜水新闻聚合器自动生成\n⏰ {datetime.now().strftime('%H:%M')}"
            
            # 发送到企业微信
            webhook_url = config["webhook_url"]
            data = {
                "msgtype": "text",
                "text": {
                    "content": content,
                    "mentioned_list": config.get("mentioned_list", [])
                }
            }
            
            response = requests.post(webhook_url, json=data, timeout=10)
            if response.status_code == 200:
                result = response.json()
                if result.get("errcode") == 0:
                    print("✅ 企业微信推送成功")
                    return True
                else:
                    print(f"❌ 企业微信推送失败: {result.get('errmsg')}")
                    return False
            else:
                print(f"❌ 企业微信API请求失败: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ 企业微信推送异常: {e}")
            return False
    
    def send_personal_wechat(self, report_data: Dict[str, Any]) -> bool:
        """个人微信推送（通过Server酱）"""
        config = self.config.get("personal_wechat", {})
        if not config.get("enabled") or not config.get("server酱_key"):
            return False
        
        try:
            stats = report_data.get("statistics", {})
            total_count = stats.get("total_count", 0)
            
            # 构建推送内容
            title = f"🌊 潜水日报 - {total_count}条新闻"
            content = f"今日发现{total_count}条潜水相关新闻，包含旅行潜点推荐等精彩内容。"
            
            # Server酱推送
            url = f"https://sctapi.ftqq.com/{config['server酱_key']}.send"
            data = {
                "title": title,
                "content": content,
                "short": f"潜水日报 {total_count}条"
            }
            
            response = requests.post(url, data=data, timeout=10)
            if response.status_code == 200:
                result = response.json()
                if result.get("code") == 0:
                    print("✅ 个人微信推送成功")
                    return True
                else:
                    print(f"❌ 个人微信推送失败: {result.get('msg')}")
                    return False
            else:
                print(f"❌ Server酱API请求失败: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ 个人微信推送异常: {e}")
            return False
    
    def send_wechat_public(self, report_data: Dict[str, Any]) -> bool:
        """微信公众号模板消息推送"""
        config = self.config.get("wechat_public", {})
        if not config.get("enabled"):
            return False
        
        # 需要实现微信公众号API调用
        # 这里提供框架，具体实现需要根据公众号配置
        print("⚠️ 微信公众号推送需要额外开发，暂未实现")
        return False
    
    def send_news_report(self, report_data: Dict[str, Any]) -> bool:
        """发送微信报告（根据配置选择推送方式）"""
        success = False
        
        # 企业微信推送
        if self.send_enterprise_wechat(report_data):
            success = True
        
        # 个人微信推送
        if self.send_personal_wechat(report_data):
            success = True
        
        # 微信公众号推送
        if self.send_wechat_public(report_data):
            success = True
        
        return success
    
    def create_config_template(self, config_file: str = "wechat_config.json"):
        """创建微信配置模板"""
        template = {
            "enterprise_wechat": {
                "enabled": False,
                "webhook_url": "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=YOUR_WEBHOOK_KEY",
                "mentioned_list": ["@all"],
                "notes": [
                    "在企业微信群中添加机器人获取webhook_url",
                    "mentioned_list可以指定@成员，@all表示@所有人"
                ]
            },
            "personal_wechat": {
                "enabled": False,
                "server酱_key": "YOUR_SERVER酱_KEY",
                "notes": [
                    "访问 https://sct.ftqq.com/ 注册Server酱",
                    "获取SendKey并填入此处"
                ]
            },
            "wechat_public": {
                "enabled": False,
                "app_id": "YOUR_APP_ID",
                "app_secret": "YOUR_APP_SECRET", 
                "template_id": "YOUR_TEMPLATE_ID",
                "openid": "USER_OPENID",
                "notes": [
                    "需要微信公众号开发者权限",
                    "配置模板消息和用户openid",
                    "此功能需要额外开发实现"
                ]
            }
        }
        
        with open(config_file, 'w', encoding='utf-8') as f:
            json.dump(template, f, indent=2, ensure_ascii=False)
        
        print(f"📝 微信配置模板已创建: {config_file}")
        print("⚠️ 请根据需要修改配置文件")

def main():
    """测试微信功能"""
    import sys
    
    if len(sys.argv) < 2:
        print("用法: python3 wechat_notifier.py <report_json_file>")
        print("或: python3 wechat_notifier.py --create-config")
        sys.exit(1)
    
    if sys.argv[1] == "--create-config":
        notifier = WeChatNotifier()
        notifier.create_config_template()
        return
    
    # 发送测试消息
    report_file = sys.argv[1]
    
    try:
        with open(report_file, 'r', encoding='utf-8') as f:
            report_data = json.load(f)
        
        notifier = WeChatNotifier()
        success = notifier.send_news_report(report_data)
        
        if success:
            print("✅ 微信推送成功")
        else:
            print("❌ 微信推送失败，请检查配置")
            
    except Exception as e:
        print(f"❌ 错误: {e}")

if __name__ == "__main__":
    main()