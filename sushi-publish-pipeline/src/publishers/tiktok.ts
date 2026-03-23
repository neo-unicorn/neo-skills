import { existsSync, mkdirSync } from "fs";
import { join } from "path";
import type { Browser, Page } from "playwright-core";

const OVERALL_TIMEOUT = 120000; // 120s overall
const UPLOAD_TIMEOUT = 60000; // 60s for image processing
const POST_TIMEOUT = 90000; // 90s for post to complete

/**
 * TikTok publisher using Playwright to connect to AdsPower browser
 * and publish photo/image posts via CDP.
 */
export class TikTokPublisher {
  private wsEndpoint: string;
  private contentDir: string;

  /**
   * @param wsEndpoint - WebSocket endpoint from AdsPowerClient.startProfile()
   * @param contentDir - Path to YYYY-MM-DD content directory
   */
  constructor(wsEndpoint: string, contentDir: string) {
    this.wsEndpoint = wsEndpoint;
    this.contentDir = contentDir;
  }

  /**
   * Publish a photo post to TikTok with image and caption.
   * @param copyText - The text content/caption of the post
   * @param imagePath - Path to image file to upload
   * @throws Error with step info on failure
   */
  async publish(copyText: string, imagePath: string): Promise<void> {
    const { chromium } = await import("playwright-core");
    const startTime = Date.now();
    let browser: Browser | null = null;
    let step = "initializing";

    const checkTimeout = () => {
      if (Date.now() - startTime > OVERALL_TIMEOUT) {
        throw new Error(`TikTok publish timeout exceeded at step: ${step}`);
      }
    };

    try {
      // Step 1: Connect via CDP
      step = "connecting to browser";
      browser = await chromium.connectOverCDP(this.wsEndpoint);

      // Step 2: Get or create page
      step = "getting page";
      let context = browser.contexts()[0];
      if (!context) {
        context = await browser.newContext();
      }
      let page = context.pages()[0];
      if (!page) {
        page = await context.newPage();
      }

      // Step 3: Navigate to TikTok upload page
      step = "navigating to tiktok upload";
      await page.goto("https://www.tiktok.com/upload", { waitUntil: "networkidle" });
      checkTimeout();

      // Step 4: Check if logged in
      step = "checking login status";
      const isLoggedIn = await this.checkLoggedIn(page);
      if (!isLoggedIn) {
        throw new Error("TikTok not logged in");
      }
      checkTimeout();

      // Step 5: Select Photo mode if needed (video mode might be default)
      step = "selecting photo mode";
      await this.selectPhotoMode(page);
      checkTimeout();

      // Step 6: Upload image
      step = "uploading image";
      await this.uploadImage(page, imagePath);
      checkTimeout();

      // Step 7: Wait for image processing to complete
      step = "waiting for image processing";
      await this.waitForImageProcessing(page);
      checkTimeout();

      // Step 8: Fill in caption/description
      step = "filling caption";
      await this.fillCaption(page, copyText);
      checkTimeout();

      // Step 9: Click Post button
      step = "clicking post button";
      await this.clickPostButton(page);

      // Step 10: Wait for success
      step = "waiting for post to complete";
      await this.waitForSuccess(page);
      checkTimeout();

      // Step 11: Take success screenshot
      step = "taking screenshot";
      await this.takeScreenshot(page, "tiktok.png");

      // Step 12: Close page (browser is managed by AdsPower)
      await page.close();
    } catch (error) {
      // Take error screenshot
      if (browser) {
        try {
          const contexts = browser.contexts();
          const firstContext = contexts[0];
          if (firstContext) {
            const pages = firstContext.pages();
            const firstPage = pages[0];
            if (firstPage) {
              await this.takeErrorScreenshot(firstPage);
            }
          }
        } catch {
          // Ignore screenshot errors during error handling
        }
      }

      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`TikTok publish failed at step "${step}": ${message}`);
    } finally {
      // Clean up - disconnect browser (AdsPower manages lifecycle)
      if (browser) {
        await browser.close();
      }
    }
  }

  private async checkLoggedIn(page: Page): Promise<boolean> {
    // Check for login page indicators
    const loginIndicators = [
      'input[name="username"]',
      'input[name="password"]',
      'input[type="password"]',
      'input[placeholder*="phone"]',
      'input[placeholder*="email"]',
      'button:has-text("Log in")',
      'button:has-text("Sign in")',
      'button:has-text("Continue")',
      '[data-e2e="login-button"]',
      'a[href="/login"]',
      'text="Log in to TikTok"',
      'text="Sign up"',
    ];

    for (const selector of loginIndicators) {
      try {
        const element = page.locator(selector).first();
        if (await element.isVisible({ timeout: 2000 }).catch(() => false)) {
          return false;
        }
      } catch {
        // Continue checking
      }
    }

    // Check for logged-in indicators
    const loggedInIndicators = [
      '[data-e2e="upload-btn"]',
      '[data-e2e="upload-button"]',
      'button:has-text("Upload")',
      'button:has-text("Select video")',
      'button:has-text("Select photo")',
      '.upload-container',
      '[class*="upload"]',
      'input[type="file"]',
    ];

    for (const selector of loggedInIndicators) {
      try {
        const element = page.locator(selector).first();
        if (await element.isVisible({ timeout: 2000 }).catch(() => false)) {
          return true;
        }
      } catch {
        // Continue checking
      }
    }

    // Check URL - if redirected to login, not logged in
    const url = page.url();
    if (url.includes("/login") || url.includes("/signup")) {
      return false;
    }

    // Default to true if we're on upload page
    return url.includes("/upload");
  }

  private async selectPhotoMode(page: Page): Promise<void> {
    // TikTok upload page might default to video mode, try to find and click Photo tab
    const photoTabSelectors = [
      'button:has-text("Photo")',
      'button:has-text("IMAGE")',
      'button:has-text("Photos")',
      'div:has-text("Photo")[role="tab"]',
      'div:has-text("Photo")[role="button"]',
      '[data-e2e="photo-tab"]',
      '[data-e2e="image-tab"]',
      'text="Photo"',
      '.tab:has-text("Photo")',
      '[class*="tab"]:has-text("Photo")',
      // Chinese variants
      'button:has-text("图文")',
      'button:has-text("图片")',
      'text="图文"',
      'text="图片"',
    ];

    for (const selector of photoTabSelectors) {
      try {
        const button = page.locator(selector).first();
        if (await button.isVisible({ timeout: 2000 }).catch(() => false)) {
          await button.click();
          await page.waitForTimeout(1000);
          return;
        }
      } catch {
        // Try next selector
      }
    }

    // If no photo tab found, we might already be in photo mode or the UI is different
    // Continue with upload
  }

  private async uploadImage(page: Page, imagePath: string): Promise<void> {
    // Find file input - may be hidden
    const fileInputSelectors = [
      'input[type="file"]',
      'input[type="file"][accept*="image"]',
      'input[type="file"][accept*="photo"]',
      '[data-e2e="upload-input"] input[type="file"]',
      '[class*="upload"] input[type="file"]',
      'input[accept*="image/jpeg"]',
      'input[accept*="image/png"]',
    ];

    let fileInput: ReturnType<Page["locator"]> | null = null;

    // Try to find visible file input first
    for (const selector of fileInputSelectors) {
      try {
        const input = page.locator(selector).first();
        const count = await input.count();
        if (count > 0) {
          // Check if it's visible or at least exists in DOM
          fileInput = input;
          break;
        }
      } catch {
        // Try next selector
      }
    }

    if (!fileInput) {
      // Try clicking upload area to trigger file input appearance
      const uploadAreaSelectors = [
        '[data-e2e="upload-btn"]',
        '[data-e2e="upload-button"]',
        'button:has-text("Select video")',
        'button:has-text("Select photo")',
        'button:has-text("Upload")',
        '[class*="upload-area"]',
        '[class*="upload-container"]',
        'div[role="button"]:has-text("Upload")',
      ];

      for (const selector of uploadAreaSelectors) {
        try {
          const uploadArea = page.locator(selector).first();
          if (await uploadArea.isVisible({ timeout: 2000 }).catch(() => false)) {
            await uploadArea.click();
            await page.waitForTimeout(1500);
            break;
          }
        } catch {
          // Try next selector
        }
      }

      // Retry finding file input after clicking
      for (const selector of fileInputSelectors) {
        try {
          const input = page.locator(selector).first();
          const count = await input.count();
          if (count > 0) {
            fileInput = input;
            break;
          }
        } catch {
          // Try next selector
        }
      }
    }

    if (!fileInput) {
      throw new Error("Could not find file upload input");
    }

    await fileInput.setInputFiles(imagePath);
  }

  private async waitForImageProcessing(page: Page): Promise<void> {
    const startTime = Date.now();

    // Wait for progress bar to disappear or preview to appear
    const progressSelectors = [
      '[class*="progress"]',
      '[class*="uploading"]',
      '[data-e2e="upload-progress"]',
      'text="Uploading"',
      'text="Processing"',
      'text="Uploading..."',
      // Chinese variants
      'text="上传中"',
      'text="处理中"',
    ];

    const previewSelectors = [
      '[data-e2e="preview"]',
      '[class*="preview"]',
      '[class*="thumbnail"]',
      'img[src*="tiktok"]',
      'img[alt*="preview"]',
      '[class*="image-preview"]',
      '[class*="media-preview"]',
    ];

    // Wait for progress to disappear (up to 60s)
    while (Date.now() - startTime < UPLOAD_TIMEOUT) {
      let progressVisible = false;

      // Check if progress is still visible
      for (const selector of progressSelectors) {
        try {
          const element = page.locator(selector).first();
          if (await element.isVisible({ timeout: 1000 }).catch(() => false)) {
            progressVisible = true;
            break;
          }
        } catch {
          // Continue checking
        }
      }

      if (!progressVisible) {
        // Check if preview is visible (upload complete)
        for (const selector of previewSelectors) {
          try {
            const element = page.locator(selector).first();
            if (await element.isVisible({ timeout: 1000 }).catch(() => false)) {
              // Image processing complete
              await page.waitForTimeout(1000); // Extra wait for stability
              return;
            }
          } catch {
            // Continue checking
          }
        }
      }

      // Wait before next check
      await page.waitForTimeout(1000);
    }

    throw new Error("Image processing timeout - progress bar did not disappear after 60s");
  }

  private async fillCaption(page: Page, copyText: string): Promise<void> {
    // Find caption input - could be contenteditable or textarea
    const captionSelectors = [
      '[data-e2e="caption"]',
      '[data-e2e="description"]',
      '[contenteditable="true"]',
      'textarea[placeholder*="caption"]',
      'textarea[placeholder*="describe"]',
      'textarea[placeholder*="tell your story"]',
      'div[contenteditable="true"]',
      '[class*="caption"] [contenteditable="true"]',
      '[class*="editor"] [contenteditable="true"]',
      // Chinese variants
      'textarea[placeholder*="描述"]',
      'textarea[placeholder*="标题"]',
      'div[placeholder*="描述"]',
      'div[placeholder*="标题"]',
    ];

    let captionField: ReturnType<Page["locator"]> | null = null;

    for (const selector of captionSelectors) {
      try {
        const field = page.locator(selector).first();
        if (await field.isVisible({ timeout: 2000 }).catch(() => false)) {
          captionField = field;
          break;
        }
      } catch {
        // Try next selector
      }
    }

    if (!captionField) {
      throw new Error("Could not find caption input field");
    }

    await captionField.click();
    await captionField.fill(copyText);
    await page.waitForTimeout(500);
  }

  private async clickPostButton(page: Page): Promise<void> {
    const postButtonSelectors = [
      '[data-e2e="post-btn"]',
      '[data-e2e="post-button"]',
      '[data-e2e="submit-btn"]',
      'button:has-text("Post")',
      'button:has-text("Publish")',
      'button[type="submit"]',
      'div[role="button"]:has-text("Post")',
      'div[role="button"]:has-text("Publish")',
      // Chinese variants
      'button:has-text("发布")',
      'button:has-text("发表")',
      'div:has-text("发布")',
      'div:has-text("发表")',
      '[class*="post-btn"]',
      '[class*="publish-btn"]',
    ];

    // Try with text filter first
    for (const selector of postButtonSelectors) {
      try {
        const element = page.locator(selector).filter({ hasText: /^(Post|Publish|发布|发表)$/i }).first();
        if (await element.isVisible({ timeout: 2000 }).catch(() => false)) {
          const isEnabled = await element.isEnabled().catch(() => false);
          if (isEnabled) {
            await element.click();
            return;
          }
        }
      } catch {
        // Try next selector
      }
    }

    // Try without text filter
    for (const selector of postButtonSelectors) {
      try {
        const element = page.locator(selector).first();
        if (await element.isVisible({ timeout: 2000 }).catch(() => false)) {
          const isEnabled = await element.isEnabled().catch(() => false);
          if (isEnabled) {
            await element.click();
            return;
          }
        }
      } catch {
        // Try next selector
      }
    }

    throw new Error("Could not find or click Post button");
  }

  private async waitForSuccess(page: Page): Promise<void> {
    const startTime = Date.now();

    const successIndicators = [
      'text="Posted"',
      'text="Published"',
      'text="Success"',
      'text="Your video has been posted"',
      'text="Your post has been published"',
      '[data-e2e="post-success"]',
      '[class*="success"]',
      // Chinese variants
      'text="发布成功"',
      'text="已发布"',
      'text="发表成功"',
      '[class*="success"]',
    ];

    const postCompleteIndicators = [
      // Post dialog/buttons gone
      '[data-e2e="post-btn"]:not([disabled])',
    ];

    while (Date.now() - startTime < POST_TIMEOUT) {
      // Check for success message
      for (const indicator of successIndicators) {
        try {
          const element = page.locator(indicator).first();
          if (await element.isVisible({ timeout: 1000 }).catch(() => false)) {
            return;
          }
        } catch {
          // Continue checking
        }
      }

      // Check if redirected away from upload page (indicates success)
      const url = page.url();
      if (!url.includes("/upload") && (url.includes("/video") || url.includes("/@"))) {
        // Redirected to video or profile page, post likely successful
        return;
      }

      // Wait before next check
      await page.waitForTimeout(2000);
    }

    throw new Error("Timeout waiting for TikTok post to complete (90s)");
  }

  private async takeScreenshot(page: Page, filename: string): Promise<void> {
    const screenshotDir = join(this.contentDir, "screenshots");
    if (!existsSync(screenshotDir)) {
      mkdirSync(screenshotDir, { recursive: true });
    }

    const screenshotPath = join(screenshotDir, filename);
    await page.screenshot({ path: screenshotPath, fullPage: true });
  }

  private async takeErrorScreenshot(page: Page): Promise<void> {
    await this.takeScreenshot(page, "tiktok_error.png");
  }
}
