# 潜水新闻聚合器 - 配置指南

## 📋 需要配置的项目

### 1. AI分析配置（推荐）

**NVIDIA API Key** - 用于AI内容分析和摘要生成

```bash
# 设置环境变量
export NVIDIA_API_KEY="your_nvidia_api_key_here"

# 或添加到 shell 配置文件（推荐）
echo 'export NVIDIA_API_KEY="your_nvidia_api_key_here"' >> ~/.zshrc
source ~/.zshrc
```

**获取方式**：
1. 访问 https://build.nvidia.com/
2. 注册并登录 NVIDIA 账户
3. 在 API Keys 页面生成新的 Key
4. 复制 Key 并配置到环境变量

---

### 2. 邮件推送配置

**已创建文件**: `email_config.json`

**配置步骤**：

#### Gmail 配置（推荐）
```json
{
  "smtp_server": "smtp.gmail.com",
  "smtp_port": 587,
  "sender_email": "your_email@gmail.com",
  "sender_password": "your_app_password",
  "recipient_emails": [
    "recipient1@example.com",
    "recipient2@example.com"
  ]
}
```

**Gmail 应用专用密码设置**：
1. 登录 Google 账户设置
2. 进入"安全性" → "两步验证"
3. 启用两步验证
4. 进入"应用专用密码"
5. 生成新密码，选择"邮件"和设备
6. 复制生成的16位密码到 `sender_password`

#### 其他邮箱配置
- **QQ邮箱**: smtp.qq.com:587
- **163邮箱**: smtp.163.com:25
- **Outlook**: smtp-mail.outlook.com:587

---

### 3. 微信推送配置

**已创建文件**: `wechat_config.json`

#### 选项1: 企业微信（推荐）
```json
{
  "enterprise_wechat": {
    "enabled": true,
    "webhook_url": "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=YOUR_WEBHOOK_KEY",
    "mentioned_list": ["@all"]
  }
}
```

**企业微信机器人设置**：
1. 在企业微信群中添加"机器人"
2. 设置机器人名称和头像
3. 复制生成的 Webhook URL
4. 替换 `YOUR_WEBHOOK_KEY`

#### 选项2: Server酱个人微信
```json
{
  "personal_wechat": {
    "enabled": true,
    "server酱_key": "YOUR_SERVER酱_KEY"
  }
}
```

**Server酱设置**：
1. 访问 https://sct.ftqq.com/
2. 微信扫码登录
3. 获取 SendKey
4. 替换 `YOUR_SERVER酱_KEY`

#### 选项3: 微信公众号（需要开发）
```json
{
  "wechat_public": {
    "enabled": true,
    "app_id": "YOUR_APP_ID",
    "app_secret": "YOUR_APP_SECRET",
    "template_id": "YOUR_TEMPLATE_ID",
    "openid": "USER_OPENID"
  }
}
```

---

### 4. 定时任务安装

```bash
# 安装定时任务
./scripts/manage_scheduler.sh install

# 查看状态
./scripts/manage_scheduler.sh status

# 测试运行
./scripts/manage_scheduler.sh test
```

---

### 5. 可选环境变量

```bash
# 邮件相关（可选，也可在配置文件中设置）
export EMAIL_SENDER="your_email@gmail.com"
export EMAIL_PASSWORD="your_app_password"
export EMAIL_RECIPIENTS="recipient1@example.com,recipient2@example.com"

# 调试模式
export DIVING_NEWS_DEBUG=true
```

---

## 🔧 快速配置检查清单

### ✅ 必需配置
- [ ] NVIDIA API Key（用于AI分析）
- [ ] 至少一种推送方式配置

### ✅ 推荐配置
- [ ] Gmail 邮件推送
- [ ] 企业微信机器人
- [ ] 定时任务安装

### ✅ 可选配置
- [ ] Server酱个人微信
- [ ] 自定义推送时间
- [ ] 关键词定制

---

## 🧪 测试配置

```bash
# 1. 测试新闻抓取
./scripts/schedule_daily_push.sh test

# 2. 测试完整流程
./scripts/schedule_daily_push.sh run

# 3. 测试邮件推送
python3 scripts/email_notifier.py reports/latest_filtered_news.json

# 4. 测试微信推送
python3 scripts/wechat_notifier.py reports/latest_filtered_news.json
```

---

## 🔍 故障排除

### AI分析问题
- 检查 `echo $NVIDIA_API_KEY` 是否有输出
- 确认 API Key 有效且有足够额度
- 查看 `reports/schedule.log` 中的错误信息

### 邮件推送问题
- 确认邮箱密码是应用专用密码（非登录密码）
- 检查 SMTP 服务器和端口配置
- 确认发件人邮箱已开启 SMTP 服务

### 微信推送问题
- 企业微信：确认 Webhook URL 有效
- Server酱：确认 SendKey 未过期
- 检查网络连接和防火墙设置

### 定时任务问题
```bash
# 查看任务状态
launchctl list | grep diving-news

# 查看日志
tail -f ~/Library/Logs/com.diving-news.daily.log

# 重启任务
./scripts/manage_scheduler.sh restart
```

---

## 📞 获取帮助

如果配置过程中遇到问题：
1. 查看详细日志：`reports/schedule.log`
2. 运行测试命令进行诊断
3. 检查配置文件格式是否正确
4. 确认网络连接正常

---

## 🔄 配置更新

修改配置后，需要重启定时任务：
```bash
./scripts/manage_scheduler.sh restart
```

或直接运行一次测试：
```bash
./scripts/manage_scheduler.sh run
```