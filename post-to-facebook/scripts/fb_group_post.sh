#!/usr/bin/env bash
# Facebook 群组发帖（支持图片 + 文字）
# 用法: ./fb_group_post.sh "文案内容" [group_id] [image_path]

set -euo pipefail
GREEN='\033[0;32m'; RED='\033[0;31m'; YELLOW='\033[1;33m'; NC='\033[0m'

TEXT="${1:-}"
GROUP_ID="${2:-1386502442841178}"
IMAGE="${3:-}"

if [ -z "$TEXT" ]; then
  echo -e "${RED}用法: $0 '帖子内容' [group_id] [image_path]${NC}"; exit 1
fi

echo -e "${YELLOW}▶ 打开群组页面...${NC}"
bb-browser open "https://www.facebook.com/groups/${GROUP_ID}" 2>&1 | grep -v "💡"
sleep 3

_snap() { bb-browser snapshot 2>&1; }
_ref() { grep -oE "$1 \[ref=[0-9]+\]" | grep -oE '[0-9]+' | head -1 || true; }

echo -e "${YELLOW}▶ 点击发帖框...${NC}"
COMPOSER_REF=$(_snap | _ref 'button "写点什么[.…]+"')
if [ -n "$COMPOSER_REF" ]; then
  bb-browser click --ref "$COMPOSER_REF" 2>&1
  sleep 2
else
  echo -e "${YELLOW}⚠️  未找到发帖按钮，尝试继续（可能已展开）${NC}"
fi

TEXTBOX_REF=$(_snap | _ref 'textbox "发布公开帖[.…]*"')
if [ -z "$TEXTBOX_REF" ]; then
  echo -e "${RED}❌ 输入框未找到，等待后重试...${NC}"
  sleep 2
  TEXTBOX_REF=$(_snap | _ref 'textbox "[^"]+"')
fi
if [ -z "$TEXTBOX_REF" ]; then
  echo -e "${RED}❌ 输入框未找到，放弃${NC}"; exit 1
fi
echo -e "${YELLOW}▶ 输入框 ref=${TEXTBOX_REF}${NC}"

# 如果有图片，点「照片/视频」按钮 → osascript 在文件对话框中选图
if [ -n "$IMAGE" ] && [ -f "$IMAGE" ]; then
  echo -e "${YELLOW}▶ 上传图片: $(basename "$IMAGE")...${NC}"
  PHOTO_REF=$(_snap | _ref 'button "照片/视频"')
  if [ -z "$PHOTO_REF" ]; then
    echo -e "${YELLOW}⚠️  照片按钮未找到，跳过图片${NC}"
  else
    bb-browser click --ref "$PHOTO_REF" 2>&1
    sleep 0.5
    osascript <<OSASCRIPT
-- 激活 Chrome 并等文件对话框真正出现
tell application "Google Chrome" to activate
tell application "System Events"
  set chromeProc to process "Google Chrome"
  -- 最多等 5 秒让 sheet（文件对话框）出现
  repeat 25 times
    try
      if exists (sheet 1 of window 1 of chromeProc) then exit repeat
    end try
    delay 0.2
  end repeat
  delay 0.3
  -- 调出"前往文件夹"输入框，粘入完整路径
  keystroke "g" using {command down, shift down}
  delay 0.8
  keystroke "${IMAGE}"
  delay 0.5
  key code 36
  delay 0.5
  key code 36
end tell
OSASCRIPT
    sleep 3     # 等图片上传预览
    echo -e "${YELLOW}▶ 图片已选择${NC}"
  fi
fi

echo -e "${YELLOW}▶ 输入文案...${NC}"
bb-browser type --ref "$TEXTBOX_REF" "$TEXT" 2>&1
sleep 1

echo -e "${YELLOW}▶ 点击发布...${NC}"
POST_REF=$(_snap | _ref 'button "发布"')
if [ -z "$POST_REF" ]; then
  echo -e "${RED}❌ 发布按钮未找到${NC}"; exit 1
fi
bb-browser click --ref "$POST_REF" 2>&1
sleep 4

echo -e "${GREEN}✅ 发布完成 → 群组 ${GROUP_ID}${NC}"
