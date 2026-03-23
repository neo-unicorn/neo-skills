#!/usr/bin/env bash
# 一键发布今日寿司内容到 Facebook 群组（图文）
# 用法: ./post_today.sh [group_id]

set -euo pipefail
GREEN='\033[0;32m'; RED='\033[0;31m'; YELLOW='\033[1;33m'; NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GROUP_ID="${1:-1386502442841178}"
TODAY=$(date +%Y-%m-%d)
CONTENT_DIR="/Users/wulingwei/neo的商业/07-内容发布/寿司/${TODAY}"
MD_FILE="${CONTENT_DIR}/consumer_文案.md"
IMG_B2B="${CONTENT_DIR}/img_facebook_1x1.png"   # 加盟推广图（1:1）
IMG_B2C="${CONTENT_DIR}/img_tiktok_2x3.png"     # 零售营销图（2:3，备用）

echo -e "${YELLOW}📅 今日: ${TODAY}${NC}"

if [ ! -f "$MD_FILE" ]; then
  echo -e "${RED}❌ 未找到文案: ${MD_FILE}${NC}"; exit 1
fi

# 提取「## 完整发布版本」下的正文
TEXT=$(awk '/^## 完整发布版本/{found=1; next} found && /^##/{exit} found && NF{print}' "$MD_FILE" \
  | sed 's/\*\*//g' | sed '/^[[:space:]]*$/d')

if [ -z "$TEXT" ]; then
  echo -e "${RED}❌ 文案提取失败${NC}"; exit 1
fi

echo -e "${YELLOW}📝 文案预览:${NC}"
echo "$TEXT" | head -4 && echo "..."

# 选图：优先 B2B 加盟图，其次 B2C 零售图，最后纯文字
IMAGE=""
if [ -f "$IMG_B2B" ]; then
  IMAGE="$IMG_B2B"
  echo -e "${YELLOW}🖼  图片: img_facebook_1x1.png（加盟推广）${NC}"
elif [ -f "$IMG_B2C" ]; then
  IMAGE="$IMG_B2C"
  echo -e "${YELLOW}🖼  图片: img_tiktok_2x3.png（零售营销）${NC}"
else
  echo -e "${YELLOW}⚠️  无图片，纯文字发布${NC}"
fi

# 检查 daemon
STATUS=$(curl -s http://localhost:19824/status 2>/dev/null || echo '{}')
CONNECTED=$(echo "$STATUS" | python3 -c "import sys,json; print(json.load(sys.stdin).get('extensionConnected',False))" 2>/dev/null || echo "False")
if [ "$CONNECTED" = "False" ]; then
  bb-browser daemon start 2>/dev/null || true; sleep 2
fi

bash "${SCRIPT_DIR}/fb_group_post.sh" "$TEXT" "$GROUP_ID" "$IMAGE"
