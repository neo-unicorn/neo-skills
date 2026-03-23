---
name: antigravity-subagent
description: 使用 Antigravity AI IDE 作为 subagent 执行代码任务。通过 opencli 的 CDP 协议控制本地 Antigravity 桌面应用，发送提示词并提取结果。当需要借助 Antigravity 写代码、调试或利用其内置模型时触发。
---

# Antigravity Subagent

通过 `opencli antigravity` CLI 控制本地 Antigravity 桌面 app，将其用作编码 subagent。

## 前提条件

Antigravity 必须以 CDP 模式运行：
```bash
antigravity-cdp          # 启动（首次或重启后执行）
opencli antigravity status  # 验证连接
```

## 标准工作流

### 1. 发送任务并等待
```bash
opencli antigravity new                          # 清空上下文（可选）
opencli antigravity send "你的提示词"
sleep 15                                          # 等待 AI 生成（复杂任务加长）
opencli antigravity read                          # 读取完整回复
```

### 2. 提取代码到文件
```bash
opencli antigravity send "用 TypeScript 实现 X 功能，只输出代码"
sleep 20
opencli antigravity extract-code > /tmp/result.ts
cat /tmp/result.ts                               # Claude 审查后再用
```

### 3. 切换模型
```bash
opencli antigravity model claude    # 使用 Claude
opencli antigravity model gemini    # 使用 Gemini
opencli antigravity model gpt4      # 使用 GPT-4
```

### 4. 实时流式监听
```bash
opencli antigravity watch &          # 后台流式输出
WATCH_PID=$!
opencli antigravity send "任务..."
# ... 等待输出完毕 ...
kill $WATCH_PID
```

## 提示词结构

给 Antigravity 的提示词要具体、只输出代码：

```
实现 [具体功能]
语言：[TypeScript/Python/...]
要求：[约束条件]
只输出代码，不要解释。
```

## 与 bash-subagent 的角色分工

| 任务类型 | 首选 | 备用 |
|---------|------|------|
| 通用代码 | `droid` | Antigravity |
| 需要特定模型（Gemini Ultra 等）| Antigravity | — |
| Antigravity 内置功能探索 | Antigravity | — |
| 前端 UI | `gemini -p` | Antigravity |

## 完整示例

**任务：用 Antigravity 写一个文件压缩工具**

```bash
# 步骤1：确保 CDP 运行
opencli antigravity status || antigravity-cdp

# 步骤2：发送任务
opencli antigravity new
opencli antigravity send "用 Python 写一个 gzip 文件压缩/解压工具，支持 compress(src, dst) 和 decompress(src, dst) 两个函数，只输出代码"

# 步骤3：等待并提取
sleep 20
opencli antigravity extract-code > /tmp/compress_tool.py

# 步骤4：Claude 审查
cat /tmp/compress_tool.py
```

## 故障排查

- **连接失败** → `antigravity-cdp` 重启
- **读取为空** → 增加 sleep 等待时间（复杂任务 30s+）
- **extract-code 无输出** → 先 `read` 确认有代码块
- **输出不完整** → 用 `watch` 模式实时监听
