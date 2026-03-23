Create file: /Users/wulingwei/neo的商业/skills/sushi-publish-pipeline/src/publishers/tiktok.ts

Implement TikTokPublisher class in TypeScript using Playwright (Bun runtime).

Constructor:
  constructor(wsEndpoint: string, contentDir: string)

Method:
  publish(copyText: string, imagePath: string): Promise<void>

Steps:
1. Connect via playwright.chromium.connectOverCDP(wsEndpoint)
2. Navigate to https://www.tiktok.com/upload (photo/image post upload page)
3. Check logged in - if redirected to login, throw "TikTok not logged in"
4. Upload image:
   - Find file input (may be hidden): input[type="file"]
   - Use page.setInputFiles(selector, imagePath)
5. Wait for image processing to complete (progress bar disappears or preview shows), timeout 60s
6. Fill in description/caption:
   - Click the caption editor (contenteditable div or textarea)
   - Type copyText
7. Click "Post" button
8. Wait for success message or redirect, timeout 90s
9. Screenshot: {contentDir}/screenshots/tiktok.png

Note: TikTok upload page may require selecting Photo mode vs Video mode.
If video mode is default, click the Photo tab first.
TikTok may show different selectors. Use flexible selectors and fallbacks.

Export: export class TikTokPublisher
