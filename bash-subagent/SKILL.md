---
name: bash-subagent
description: Use when delegating code, frontend, or review tasks to CLI subagents (droid, codex, gemini) via bash. Covers agent role assignment, command syntax, fallback order, and when to switch agents.
---

# Bash Subagent Orchestration

## Overview

Claude Code 制定计划，通过 Bash 工具调用 CLI subagent 执行。三个 CLI 各司其职，Claude Code 负责计划、拆分任务、整合结果。

**角色分配（默认）：**

| 角色 | 默认工具 | 备用 |
|------|---------|------|
| 代码执行 | `droid` | `codex`（备用） |
| 前端开发 | `gemini` | `droid` |
| 代码审查 | `codex review` | — |

## 工作流

```dot
digraph flow {
    "Claude Code 制定计划" [shape=doublecircle];
    "拆分任务类型" [shape=diamond];
    "代码任务?" [shape=diamond];
    "前端任务?" [shape=diamond];
    "审查任务?" [shape=diamond];
    "droid exec" [shape=box];
    "droid 失败?" [shape=diamond];
    "codex exec (备用)" [shape=box];
    "gemini -p" [shape=box];
    "codex review" [shape=box];
    "整合结果" [shape=doublecircle];

    "Claude Code 制定计划" -> "拆分任务类型";
    "拆分任务类型" -> "代码任务?";
    "拆分任务类型" -> "前端任务?";
    "拆分任务类型" -> "审查任务?";
    "代码任务?" -> "droid exec" [label="yes"];
    "droid exec" -> "droid 失败?" ;
    "droid 失败?" -> "codex exec (备用)" [label="yes"];
    "droid 失败?" -> "整合结果" [label="no"];
    "codex exec (备用)" -> "整合结果";
    "前端任务?" -> "gemini -p" [label="yes"];
    "gemini -p" -> "整合结果";
    "审查任务?" -> "codex review" [label="yes"];
    "codex review" -> "整合结果";
}
```

## 命令速查

### droid — 默认代码执行

```bash
# 标准代码任务（推荐）
droid exec --auto medium "实现 X 功能，在 src/ 目录下"

# 高权限（需要 git push / 部署）
droid exec --auto high "修复 bug，运行测试，commit 并 push"

# 只读分析（默认，不加 --auto）
droid exec "分析认证系统并生成迁移计划"

# 指定工作目录
droid exec --auto medium --cwd /path/to/project "任务描述"
```

**autonomy 选择：**
- 无 `--auto`：只读，适合分析规划
- `--auto low`：文件编辑，不安装包
- `--auto medium`：开发任务（推荐日常）
- `--auto high`：含 git push、部署

### codex — 备用代码执行 & 代码审查

```bash
# 代码执行（droid 失败时）
codex exec --full-auto "任务描述"

# 代码审查（默认审查工具）
codex review                          # 审查当前未提交变更
codex review --base main              # 对比 main 分支审查
codex review --uncommitted            # 审查 staged + unstaged
codex review "重点检查安全漏洞和性能问题"  # 自定义审查重点
```

### gemini — 默认前端 subagent

```bash
# 前端任务（-y 自动确认，免交互）
gemini -p "创建 React 登录组件，使用 Tailwind CSS" -y

# 含文件上下文
gemini -p "优化这个组件的性能" -y --all-files

# 指定模型
gemini -p "任务描述" -y -m gemini-2.5-pro
```

## 使用原则

### 任务拆分准则

拆分独立任务时可**并行**（在单条消息里发多个 Bash 调用）：
- 后端 API 实现 → droid
- 前端 UI 组件 → gemini
- 同时运行，无状态冲突

串行的场景：
- codex review 必须在代码写完之后
- 依赖上一步输出的任务

### 提示词结构（给 subagent 的）

```
[明确目标]: 实现 X
[约束]: 只修改 src/auth/ 目录
[预期输出]: 返回修改了哪些文件及变更摘要
[不要做]: 不要修改测试文件
```

### droid 转 codex 的时机

切换到 codex 备用的条件：
- droid 连续失败或输出不符合预期
- 任务需要 OpenAI 模型能力（`-m o3`）
- droid API key 不可用

```bash
# droid 失败后切换
codex exec --full-auto -s workspace-write "继续执行：实现 X 功能"
```

## 常见错误

**❌ 让 subagent 自己规划**
```bash
droid exec --auto medium "帮我规划并实现整个认证系统"
```
**✅ Claude Code 规划，subagent 只执行**
```bash
droid exec --auto medium "实现 JWT token 验证中间件，路径 src/middleware/auth.ts，接口见 spec.md"
```

---

**❌ 前端任务给 droid**（能用，但 gemini 更擅长）
```bash
droid exec --auto medium "创建 React Dashboard 页面"
```
**✅ 前端任务给 gemini**
```bash
gemini -p "创建 React Dashboard 页面，使用 shadcn/ui 组件库" -y
```

---

**❌ 漏掉 -y，gemini 卡在交互等待**
```bash
gemini -p "优化样式"   # 会等待用户确认
```
**✅ 加 -y 自动确认**
```bash
gemini -p "优化样式" -y
```

## 完整示例

**任务：** 实现用户登录功能（后端 API + 前端表单 + 代码审查）

**第一步 — Claude Code 制定计划：**
```
1. 后端：src/api/auth.ts 实现 /login POST 端点（JWT）
2. 前端：src/components/LoginForm.tsx（React + Tailwind）
3. 审查：检查安全问题
```

**第二步 — 并行执行后端和前端：**
```bash
# 同时发出两个 Bash 调用
droid exec --auto medium "实现 src/api/auth.ts 的 /login 端点，返回 JWT，不要修改其他文件"
gemini -p "创建 src/components/LoginForm.tsx，调用 /api/login，Tailwind 样式，无第三方 UI 库" -y
```

**第三步 — 代码审查：**
```bash
codex review "重点检查 JWT 实现的安全漏洞和前端的 XSS 风险"
```

**第四步 — Claude Code 整合：** 阅读三个 subagent 的输出，解决冲突，确认完整性。
