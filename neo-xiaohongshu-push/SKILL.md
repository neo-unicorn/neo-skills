---
name: neo-xiaohongshu-push
description: 将内容自动存入小红书草稿箱（Chrome CDP 方案，无需 API）。使用已登录的 Chrome Tab，自动填写标题、正文、上传图片并点击"暂存离开"。人工在手机 App 检查草稿后手动发布。当用户说"发小红书"、"存草稿"、"推送到小红书"时使用。
---

# Neo 小红书草稿推送

通过 Chrome CDP 自动将内容存入小红书创作者平台草稿箱，人工审核后手动发布。

## 工作原理

```
内容文件（标题+正文+图片）
    ↓
Chrome CDP 连接已登录的小红书 Tab
    ↓
自动：切换图文模式 → 上传图片 → 填写标题/正文 → 点击"暂存离开"
    ↓
手机 App 草稿箱 → 人工检查 → 手动发布
```

**优点**：真实浏览器操作，不走 API，账号安全，发布权重高。

## 前提条件

- Chrome 已开启远程调试：`chrome://inspect/#devices` → 开启
- Chrome 中有已登录小红书创作者平台的 Tab（`creator.xiaohongshu.com`）
- Node.js 22+

## Script Directory

`SKILL_DIR` = 此 SKILL.md 所在目录

| 脚本 | 用途 |
|------|------|
| `scripts/xhs-draft.mjs` | 存草稿主脚本 |

## 用法

```bash
node ${SKILL_DIR}/scripts/xhs-draft.mjs \
  --title "标题（≤20字）" \
  --body "正文内容 #话题1 #话题2" \
  --image /path/to/image1.png \
  --image /path/to/image2.png
```

### 参数

| 参数 | 必填 | 说明 |
|------|------|------|
| `--title` | ✅ | 笔记标题，建议 ≤ 20 字 |
| `--body` | ✅ | 正文，含 hashtag（如 `#潜水`），建议 300-500 字 |
| `--image` | ✅ | 图片路径（可多次使用，最多 9 张） |

### 示例

```bash
node ${SKILL_DIR}/scripts/xhs-draft.mjs \
  --title "潜水初体验丨第一次下水的感觉" \
  --body "第一次穿上潜水装备，心跳加速又充满期待 🤿\n\n📍 菲律宾马尼拉\n✅ 零基础可报名\n\n#潜水 #菲律宾潜水 #独角兽潜水UDC" \
  --image /Users/wulingwei/neo的商业/07-内容发布/潜水/2026-03-20/xhs-01.png
```

## 与内容流水线集成

从 `07-内容发布/` 目录读取当日内容：

```bash
DATE=$(date +%Y-%m-%d)
CONTENT_DIR="/Users/wulingwei/neo的商业/07-内容发布/潜水/${DATE}"

node ${SKILL_DIR}/scripts/xhs-draft.mjs \
  --title "$(cat ${CONTENT_DIR}/xhs_标题.txt)" \
  --body "$(cat ${CONTENT_DIR}/xhs_文案.txt)" \
  --image "${CONTENT_DIR}/xhs-01.png" \
  --image "${CONTENT_DIR}/xhs-02.png"
```

## 测试计划（2026-03-20 ~ 2026-03-22）

- 每天 2 条草稿，人工手机检查后发布
- 评估指标：成功率、selector 稳定性、账号安全

**成功率 ≥ 5/6 → 接入自动化流水线**

## 故障排除

| 问题 | 解决方法 |
|------|----------|
| `未找到小红书 Tab` | 在 Chrome 中打开 `creator.xiaohongshu.com` 并登录 |
| `未找到文件上传 input` | 确认页面已切换到"上传图文"，等页面完全加载后重试 |
| `"暂存离开"按钮未找到` | 图片/标题未填完，脚本会报错退出，检查错误信息 |
| Chrome 未响应 | 重启 Chrome，重新在 `chrome://inspect` 开启调试 |

## 账号配置

当前测试账号：**独角兽潜水UDC**
Chrome Tab 在 `creator.xiaohongshu.com/publish/publish` 保持登录状态即可，脚本自动识别。
