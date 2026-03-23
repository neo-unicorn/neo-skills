#!/bin/bash
# 潜水新闻定时推送脚本
# 每天 8:00 自动运行

set -e

# 配置参数
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_DIR="$(dirname "$SCRIPT_DIR")"
REPORTS_DIR="$SKILL_DIR/reports"
TEMP_DIR="/tmp/diving_news"
LOG_FILE="$REPORTS_DIR/schedule.log"

# 创建必要的目录
mkdir -p "$REPORTS_DIR"
mkdir -p "$TEMP_DIR"

# 日志函数
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

# 错误处理
error_exit() {
    log "❌ 错误: $1"
    exit 1
}

# 通知函数
send_notification() {
    local title="$1"
    local message="$2"
    
    # macOS 系统通知
    if command -v osascript >/dev/null 2>&1; then
        osascript -e "display notification \"$message\" with title \"$title\""
    fi
    
    # 如果有其他通知方式（如邮件、微信等），可以在这里添加
}

# 主流程
main() {
    log "🚀 开始执行潜水新闻聚合任务"
    
    # 1. 抓取新闻
    log "📡 正在抓取潜水新闻..."
    python3 "$SCRIPT_DIR/fetch_diving_news.py" \
        --source all \
        --limit 15 \
        --deep \
        --output "$TEMP_DIR/raw_news.json" || error_exit "新闻抓取失败"
    
    # 检查是否获取到新闻
    if [ ! -s "$TEMP_DIR/raw_news.json" ]; then
        log "⚠️ 未获取到新闻内容，任务结束"
        send_notification "潜水新闻提醒" "今日未获取到潜水相关新闻"
        exit 0
    fi
    
    news_count=$(jq length "$TEMP_DIR/raw_news.json" 2>/dev/null || echo "0")
    log "📊 成功抓取 $news_count 条新闻"
    
    # 2. AI 筛选和分析
    log "🤖 正在分析新闻内容..."
    python3 "$SCRIPT_DIR/filter_diving_content.py" \
        "$TEMP_DIR/raw_news.json" \
        "$TEMP_DIR/filtered_news.json" \
        3 || error_exit "AI 筛选失败"
    
    # 检查筛选结果
    if [ ! -s "$TEMP_DIR/filtered_news.json" ]; then
        log "⚠️ 没有通过筛选的潜水相关新闻"
        send_notification "潜水新闻提醒" "今日无符合条件的潜水相关新闻"
        exit 0
    fi
    
    # 3. 生成报告
    log "📝 正在生成报告..."
    python3 "$SCRIPT_DIR/generate_diving_report.py" \
        "$TEMP_DIR/filtered_news.json" \
        "$REPORTS_DIR" || error_exit "报告生成失败"
    
    # 获取最新生成的报告文件
    latest_md=$(ls -t "$REPORTS_DIR"/*.md 2>/dev/null | head -1)
    latest_html=$(ls -t "$REPORTS_DIR"/*.html 2>/dev/null | head -1)
    
    # 4. 推送通知
    if [ -n "$latest_md" ]; then
        # 从报告中提取关键信息用于通知
        summary_count=$(jq -r '.statistics.total_count' "$TEMP_DIR/filtered_news.json" 2>/dev/null || echo "0")
        categories=$(jq -r '.statistics.categories | to_entries[] | "\(.key):\(.value)"' "$TEMP_DIR/filtered_news.json" 2>/dev/null | head -3 | tr '\n' ', ' | sed 's/,$//')
        
        notification_message="今日发现 $summary_count 条潜水相关新闻"
        if [ -n "$categories" ] && [ "$categories" != "" ]; then
            notification_message="$notification_message，包含: $categories"
        fi
        
        log "📢 发送系统通知"
        send_notification "🌊 潜水日报" "$notification_message"
        
        # 邮件推送
        log "📧 发送邮件推送"
        python3 "$SCRIPT_DIR/email_notifier.py" "$TEMP_DIR/filtered_news.json" "$latest_html" "$latest_md" || log "⚠️ 邮件推送失败"
        
        # 微信推送
        log "💬 发送微信推送"
        python3 "$SCRIPT_DIR/wechat_notifier.py" "$TEMP_DIR/filtered_news.json" || log "⚠️ 微信推送失败"
        
        # 也可以打开最新报告（可选）
        # open "$latest_html"
    fi
    
    # 5. 清理临时文件
    rm -rf "$TEMP_DIR"
    
    log "✅ 潜水新闻聚合任务完成"
    
    # 输出结果摘要
    if [ -n "$latest_md" ]; then
        log "📄 报告文件:"
        log "  - Markdown: $latest_md"
        if [ -n "$latest_html" ]; then
            log "  - HTML: $latest_html"
        fi
    fi
}

# 检查依赖
check_dependencies() {
    local missing_deps=()
    
    if ! command -v python3 >/dev/null 2>&1; then
        missing_deps+=("python3")
    fi
    
    if ! command -v jq >/dev/null 2>&1; then
        missing_deps+=("jq")
    fi
    
    if [ ${#missing_deps[@]} -gt 0 ]; then
        error_exit "缺少依赖: ${missing_deps[*]}"
    fi
}

# 执行前检查
check_dependencies

# 如果有参数，可以指定特定的操作
case "${1:-run}" in
    "run")
        main
        ;;
    "test")
        log "🧪 测试模式：仅执行抓取步骤"
        python3 "$SCRIPT_DIR/fetch_diving_news.py" --source scubaboard,deeperblue --limit 3 --output "$TEMP_DIR/test.json"
        log "✅ 测试完成，结果保存在: $TEMP_DIR/test.json"
        ;;
    "status")
        log "📈 查看最近的报告:"
        ls -la "$REPORTS_DIR" | head -10
        ;;
    "clean")
        log "🧹 清理旧报告（保留最近7天）"
        find "$REPORTS_DIR" -name "*.json" -mtime +7 -delete 2>/dev/null || true
        find "$REPORTS_DIR" -name "*.md" -mtime +7 -delete 2>/dev/null || true
        find "$REPORTS_DIR" -name "*.html" -mtime +7 -delete 2>/dev/null || true
        log "✅ 清理完成"
        ;;
    *)
        echo "用法: $0 {run|test|status|clean}"
        echo "  run   - 执行完整的新闻聚合流程"
        echo "  test  - 测试新闻抓取功能"
        echo "  status- 查看最近报告状态"
        echo "  clean - 清理旧报告文件"
        exit 1
        ;;
esac