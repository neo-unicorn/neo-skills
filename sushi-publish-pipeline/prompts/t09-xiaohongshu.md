Create file: /Users/wulingwei/neo的商业/skills/sushi-publish-pipeline/src/publishers/xiaohongshu.ts

Implement XiaohongshuPublisher class in TypeScript using Playwright (Bun runtime).

Constructor:
  constructor(wsEndpoint: string, contentDir: string)

Method:
  publish(copyText: string, imagePath: string): Promise<void>
  - copyText: full post text; first line used as title (max 20 chars), rest as body
  - imagePath: image to upload

Steps:
1. Connect via playwright.chromium.connectOverCDP(wsEndpoint)
2. Navigate to https://creator.xiaohongshu.com/publish/publish
3. Check logged in (if login page detected, throw "小红书 not logged in")
4. Click "上传图文" (upload image+text) option if not already selected
5. Upload image:
   - Find file input or upload button
   - Use page.setInputFiles or click upload area
6. Wait for image upload complete (thumbnail appears), timeout 60s
7. Fill title: extract first line of copyText (max 20 chars), type into title field
8. Fill body: type remaining text into content/body editor
9. Add hashtags if present in copyText (lines starting with #)
10. Click "发布" (publish) button
11. Wait for success, timeout 90s
12. Screenshot: {contentDir}/screenshots/xiaohongshu.png

Error handling: screenshot to {contentDir}/screenshots/xiaohongshu_error.png on failure, throw with step context.

Export: export class XiaohongshuPublisher
