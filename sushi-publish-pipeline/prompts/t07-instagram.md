Create file: /Users/wulingwei/neo的商业/skills/sushi-publish-pipeline/src/publishers/instagram.ts

Implement InstagramPublisher class in TypeScript using Playwright (Bun runtime).

Constructor:
  constructor(wsEndpoint: string, contentDir: string)

Method:
  publish(copyText: string, imagePath: string): Promise<void>

Steps:
1. Connect via playwright.chromium.connectOverCDP(wsEndpoint)
2. Navigate to https://www.instagram.com
3. Check logged in (if login form detected, throw "Instagram not logged in")
4. Click "New post" button (+ icon in nav, or "Create" button)
   - Selectors to try: [aria-label="New post"], svg[aria-label="New post"], a[href="/create/style/"]
5. In the file picker dialog, upload imagePath (use page.setInputFiles or trigger input)
6. Click "Next" through the crop/filter screens (usually 2x)
7. On caption screen: click caption textarea, type copyText
8. Click "Share" button
9. Wait for success (return to feed or success indicator), timeout 90s
10. Screenshot: {contentDir}/screenshots/instagram.png

Error handling: screenshot on failure to {contentDir}/screenshots/instagram_error.png, throw with details.

Note: Instagram web may show mobile prompts - dismiss any "Get the app" dialogs.

Export: export class InstagramPublisher
