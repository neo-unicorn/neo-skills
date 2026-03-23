#!/bin/bash
# 潜水新闻聚合器 - 快速部署和测试脚本

set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️ $1${NC}"
}

print_header() {
    echo -e "${BLUE}🌊 潜水新闻聚合器 - 快速部署${NC}"
    echo -e "${BLUE}===================================${NC}"
}

# 进入项目目录
PROJECT_DIR="/Users/wulingwei/.claude/skills/diving-news-aggregator"
cd "$PROJECT_DIR"

print_header

print_info "1. 检查项目文件..."
if [ -f "scripts/fetch_diving_news.py" ] && [ -f "scripts/filter_diving_content.py" ]; then
    print_success "核心脚本文件完整"
else
    echo "❌ 核心文件缺失"
    exit 1
fi

print_info "2. 安装Python依赖..."
pip3 install -r requirements.txt --quiet
print_success "Python依赖安装完成"

print_info "3. 设置执行权限..."
chmod +x scripts/*.sh
print_success "执行权限设置完成"

print_info "4. 创建必要目录..."
mkdir -p reports
touch reports/.gitkeep
print_success "目录结构创建完成"

print_info "5. 测试新闻抓取（少量数据）..."
if python3 scripts/fetch_diving_news.py --source scubaboard --limit 2 --output /tmp/test_news.json; then
    print_success "新闻抓取测试通过"
    rm -f /tmp/test_news.json
else
    print_info "新闻抓取测试失败（可能是网络问题）"
fi

print_info "6. 检查配置文件状态..."
if [ -f "email_config.json" ]; then
    if grep -q "your_email@gmail.com" email_config.json; then
        print_info "📧 邮件配置需要修改"
    else
        print_success "📧 邮件配置已完成"
    fi
else
    print_info "📧 邮件配置不存在"
fi

if [ -f "wechat_config.json" ]; then
    if grep -q "YOUR" wechat_config.json; then
        print_info "💬 微信配置需要修改"
    else
        print_success "💬 微信配置已完成"
    fi
else
    print_info "💬 微信配置不存在"
fi

print_info "7. 检查API配置..."
if [ -n "$NVIDIA_API_KEY" ]; then
    print_success "🤖 NVIDIA API Key已配置"
else
    print_info "🤖 NVIDIA API Key未配置（AI分析功能将不可用）"
fi

echo
print_success "🎉 潜水新闻聚合器部署完成！"
echo
print_info "📋 下一步操作："
echo "  1. 配置NVIDIA API Key:"
echo "     export NVIDIA_API_KEY=\"your_api_key_here\""
echo "  2. 配置邮件推送: 编辑 email_config.json"
echo "  3. 配置微信推送: 编辑 wechat_config.json"
echo "  4. 安装定时任务:"
echo "     ./scripts/manage_scheduler.sh install"
echo "  5. 测试运行:"
echo "     ./scripts/manage_scheduler.sh test"
echo
print_info "📖 详细文档:"
echo "  - 配置指南: CONFIG_GUIDE.md"
echo "  - 项目说明: SKILL.md"
echo "  - 使用帮助: ./scripts/manage_scheduler.sh help"
echo
print_success "🌊 享受您的每日潜水新闻吧！"