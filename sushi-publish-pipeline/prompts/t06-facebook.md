Create file: /Users/wulingwei/neo的商业/skills/sushi-publish-pipeline/src/publishers/facebook.ts

Implement FacebookPublisher class in TypeScript using Playwright (Bun runtime).

The publisher connects to an already-running AdsPower browser profile via CDP wsEndpoint.

Constructor:
  constructor(wsEndpoint: string, contentDir: string)
  - wsEndpoint: from AdsPowerClient.startProfile()
  - contentDir: path to YYYY-MM-DD content directory (e.g. ~/neo的商业/07-内容发布/寿司/2026-03-13)

Method:
  publish(copyText: string, imagePath: string): Promise<void>

Steps:
1. Connect via playwright.chromium.connectOverCDP(wsEndpoint)
2. Get or create page, navigate to https://www.facebook.com
3. Wait for page to be ready (not login page - if login page detected, throw "Facebook not logged in")
4. Click "Create post" / "What's on your mind" input box
   - Try selectors: [data-testid="status-attachment-mentions-input"], [aria-label*="mind"], [aria-placeholder*="mind"]
5. Type copyText into the post composer
6. If imagePath exists: click photo/video button, upload file
7. Click "Post" button
8. Wait for success (post feed item appears, or URL changes), timeout 90s
9. Take screenshot: save to {contentDir}/screenshots/facebook.png (create dir if needed)
10. Close the page (don't close browser - AdsPower manages lifecycle)

Error handling:
- On any step failure: take screenshot to {contentDir}/screenshots/facebook_error.png, then throw with step info
- Overall timeout: 120s

Export: export class FacebookPublisher
