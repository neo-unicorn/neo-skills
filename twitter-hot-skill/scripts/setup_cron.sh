# Crontab定时任务配置
# 每天早上9点自动生成选题报告

# 0 9 * * * cd /path/to/twitter-hot-skill && python3 scripts/daily_topics_generator.py --output "reports/daily_topics_$(date +\%Y\%m\%d).md"

# 使用方法：
# 1. 编辑crontab: crontab -e
# 2. 添加上面这行内容
# 3. 保存退出

# 验证定时任务：
# crontab -l  # 查看当前定时任务
# tail -f /var/log/cron  # 查看cron日志 (macOS可能不同)

# 注意事项：
# 1. 确保python3脚本有执行权限
# 2. 确保环境变量TWITTER_BEARER_TOKEN已设置
# 3. 确保reports目录存在且有写权限
# 4. 时区设置正确 (系统时区应该为本地时区)