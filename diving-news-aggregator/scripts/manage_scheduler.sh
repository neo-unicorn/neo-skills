#!/bin/bash
# 潜水新闻定时任务安装和管理脚本

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_DIR="$(dirname "$SCRIPT_DIR")"
PLIST_FILE="$SCRIPT_DIR/com.diving-news.daily.plist"
LAUNCHD_PLIST="$HOME/Library/LaunchAgents/com.diving-news.daily.plist"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️ $1${NC}"
}

print_info() {
    echo -e "ℹ️ $1"
}

# 检查是否已安装
is_installed() {
    launchctl list | grep -q "com.diving-news.daily" 2>/dev/null
}

# 安装定时任务
install_scheduler() {
    print_info "安装潜水新闻定时任务..."
    
    # 检查文件是否存在
    if [ ! -f "$PLIST_FILE" ]; then
        print_error "plist文件不存在: $PLIST_FILE"
        exit 1
    fi
    
    # 检查NVIDIA_API_KEY是否配置
    if grep -q "YOUR_NVIDIA_API_KEY_HERE" "$PLIST_FILE"; then
        print_warning "请在plist文件中配置NVIDIA_API_KEY"
        read -p "请输入您的NVIDIA API Key (留空跳过): " api_key
        if [ -n "$api_key" ]; then
            sed -i '' "s/YOUR_NVIDIA_API_KEY_HERE/$api_key/" "$PLIST_FILE"
            print_success "API Key已配置"
        else
            print_warning "跳过API Key配置，部分功能可能不可用"
        fi
    fi
    
    # 创建LaunchAgents目录
    mkdir -p "$HOME/Library/LaunchAgents"
    
    # 复制plist文件
    cp "$PLIST_FILE" "$LAUNCHD_PLIST"
    print_success "plist文件已复制到LaunchAgents目录"
    
    # 加载定时任务
    launchctl load "$LAUNCHD_PLIST"
    print_success "定时任务已加载"
    
    print_info "定时任务将在每天早上8:00自动运行"
    print_info "使用 './manage_scheduler.sh status' 查看状态"
}

# 卸载定时任务
uninstall_scheduler() {
    print_info "卸载潜水新闻定时任务..."
    
    if is_installed; then
        # 卸载任务
        launchctl unload "$LAUNCHD_PLIST" 2>/dev/null || true
        print_success "定时任务已卸载"
    else
        print_warning "定时任务未安装"
    fi
    
    # 删除plist文件
    if [ -f "$LAUNCHD_PLIST" ]; then
        rm "$LAUNCHD_PLIST"
        print_success "plist文件已删除"
    fi
}

# 查看状态
show_status() {
    print_info "潜水新闻定时任务状态:"
    
    if is_installed; then
        print_success "定时任务已安装并运行"
        
        # 显示下次运行时间
        next_run=$(launchctl list | grep "com.diving-news.daily" | awk '{print $1}')
        print_info "进程ID: $next_run"
    else
        print_warning "定时任务未安装"
    fi
    
    # 显示最近的报告
    reports_dir="$SKILL_DIR/reports"
    if [ -d "$reports_dir" ]; then
        print_info "最近报告:"
        ls -lt "$reports_dir"/*.md 2>/dev/null | head -5 | awk '{print "  " $9 " (" $6 $7 $8 ")"}' || print_warning "暂无报告文件"
    else
        print_warning "报告目录不存在"
    fi
    
    # 显示日志
    log_file="$reports_dir/schedule.log"
    if [ -f "$log_file" ]; then
        print_info "最近日志:"
        tail -5 "$log_file" | sed 's/^/  /'
    fi
}

# 立即运行一次
run_now() {
    print_info "立即运行潜水新闻聚合..."
    
    if [ -f "$SCRIPT_DIR/schedule_daily_push.sh" ]; then
        "$SCRIPT_DIR/schedule_daily_push.sh" run
        print_success "立即运行完成"
    else
        print_error "脚本文件不存在"
    fi
}

# 测试运行
test_run() {
    print_info "测试运行潜水新闻抓取..."
    
    if [ -f "$SCRIPT_DIR/schedule_daily_push.sh" ]; then
        "$SCRIPT_DIR/schedule_daily_push.sh" test
        print_success "测试运行完成"
    else
        print_error "脚本文件不存在"
    fi
}

# 重启定时任务
restart_scheduler() {
    print_info "重启潜水新闻定时任务..."
    
    if is_installed; then
        launchctl unload "$LAUNCHD_PLIST" 2>/dev/null || true
        launchctl load "$LAUNCHD_PLIST"
        print_success "定时任务已重启"
    else
        print_error "定时任务未安装，请先安装"
    fi
}

# 显示帮助
show_help() {
    echo "潜水新闻定时任务管理脚本"
    echo ""
    echo "用法: $0 {install|uninstall|status|run|test|restart|help}"
    echo ""
    echo "命令:"
    echo "  install   - 安装定时任务（每天8:00运行）"
    echo "  uninstall - 卸载定时任务"
    echo "  status    - 查看任务状态和最近报告"
    echo "  run       - 立即运行一次完整流程"
    echo "  test      - 测试运行（仅抓取测试）"
    echo "  restart   - 重启定时任务"
    echo "  help      - 显示此帮助信息"
    echo ""
    echo "注意: 安装前请确保配置了NVIDIA_API_KEY以获得最佳体验"
}

# 主函数
main() {
    case "${1:-help}" in
        "install")
            install_scheduler
            ;;
        "uninstall")
            uninstall_scheduler
            ;;
        "status")
            show_status
            ;;
        "run")
            run_now
            ;;
        "test")
            test_run
            ;;
        "restart")
            restart_scheduler
            ;;
        "help"|"--help"|"-h")
            show_help
            ;;
        *)
            print_error "未知命令: $1"
            show_help
            exit 1
            ;;
    esac
}

main "$@"