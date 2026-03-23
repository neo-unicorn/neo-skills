#!/usr/bin/env bash
# 每日定时发帖测试脚本（测试期：2026-03-15 ~ 2026-03-17，每天2次）

set -euo pipefail
GREEN='\033[0;32m'; RED='\033[0;31m'; YELLOW='\033[1;33m'; NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TODAY=$(date +%Y-%m-%d)
END_DATE="2026-03-17"
LOG_FILE="/Users/wulingwei/neo的商业/skills/post-to-facebook/test_log.txt"

echo "$(date '+%Y-%m-%d %H:%M:%S') ▶ 开始执行" | tee -a "$LOG_FILE"

# 超过测试期则退出
if [[ "$TODAY" > "$END_DATE" ]]; then
  echo "$(date '+%Y-%m-%d %H:%M:%S') ✅ 测试期结束（${END_DATE}），跳过执行" | tee -a "$LOG_FILE"
  exit 0
fi

# 确认 daemon 运行
STATUS=$(curl -s http://localhost:19824/status 2>/dev/null || echo '{}')
CONNECTED=$(echo "$STATUS" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('extensionConnected',False))" 2>/dev/null || echo "False")

if [ "$CONNECTED" = "False" ]; then
  echo "$(date '+%Y-%m-%d %H:%M:%S') ⚠️  Chrome 扩展未连接，尝试启动 daemon..." | tee -a "$LOG_FILE"
  bb-browser daemon start 2>/dev/null || true
  sleep 3
fi

# 执行发帖
echo "$(date '+%Y-%m-%d %H:%M:%S') 📤 发布到 Facebook 群组..." | tee -a "$LOG_FILE"
if bash "${SCRIPT_DIR}/post_today.sh" >> "$LOG_FILE" 2>&1; then
  echo "$(date '+%Y-%m-%d %H:%M:%S') ✅ 发帖成功" | tee -a "$LOG_FILE"
else
  echo "$(date '+%Y-%m-%d %H:%M:%S') ❌ 发帖失败，查看日志: ${LOG_FILE}" | tee -a "$LOG_FILE"
fi
echo "---" | tee -a "$LOG_FILE"
