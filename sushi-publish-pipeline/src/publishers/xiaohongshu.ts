import { existsSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import type { Browser, Page, ElementHandle } from "playwright-core";

export class XiaohongshuPublisher {
  private wsEndpoint: string;
  private contentDir: string;

  constructor(wsEndpoint: string, contentDir: string) {
    this.wsEndpoint = wsEndpoint;
    this.contentDir = contentDir;
  }

  async publish(copyText: string, imagePath: string): Promise<void> {
    const { chromium } = await import("playwright-core");
    let browser: Browser | null = null;

    try {
      // Step 1: Connect to browser via CDP
      browser = await chromium.connectOverCDP(this.wsEndpoint);
      const context = browser.contexts()[0] || (await browser.newContext());
      const page = await context.newPage();

      // Step 2: Navigate to xiaohongshu creator page
      await this.stepNavigate(page);

      // Step 3: Check logged in
      await this.stepCheckLogin(page);

      // Step 4: Click "上传图文" option
      await this.stepSelectImageTextOption(page);

      // Step 5: Upload image
      await this.stepUploadImage(page, imagePath);

      // Step 6: Wait for image upload complete
      await this.stepWaitForImageUpload(page);

      // Step 7: Fill title (first line, max 20 chars)
      await this.stepFillTitle(page, copyText);

      // Step 8: Fill body
      await this.stepFillBody(page, copyText);

      // Step 9: Add hashtags if present
      await this.stepAddHashtags(page, copyText);

      // Step 10: Click publish
      await this.stepClickPublish(page);

      // Step 11: Wait for success
      await this.stepWaitForSuccess(page);

      // Step 12: Take screenshot
      await this.takeScreenshot(page, "xiaohongshu.png");
    } catch (error) {
      // Take error screenshot
      if (browser) {
        try {
          const contexts = browser.contexts();
          if (contexts.length > 0) {
            const pages = contexts[0]!.pages();
            if (pages.length > 0) {
              await this.takeErrorScreenshot(pages[0]!);
            }
          }
        } catch {
          // Ignore screenshot errors
        }
      }

      throw error;
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }

  private async stepNavigate(page: Page): Promise<void> {
    try {
      await page.goto("https://creator.xiaohongshu.com/publish/publish", {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });
      // Wait a bit for page to fully render
      await page.waitForTimeout(2000);
    } catch (error) {
      throw new Error(`Step: Navigate to xiaohongshu - ${(error as Error).message}`);
    }
  }

  private async stepCheckLogin(page: Page): Promise<void> {
    try {
      // Check for login indicators - if we see login-related elements, we're not logged in
      const loginIndicators = [
        'text="登录"',
        'text="手机号登录"',
        '.login-container',
        '[class*="login"]',
        'input[placeholder*="手机号"]',
        'input[placeholder*="验证码"]',
      ];

      for (const selector of loginIndicators) {
        const element = await page.$(selector);
        if (element) {
          throw new Error("小红书 not logged in");
        }
      }

      // Also check if we're on the publish page by looking for publish-related elements
      const publishElements = await page.$('text="发布笔记"');
      const uploadElements = await page.$('text="上传图文"');
      const uploadBtn = await page.$('[class*="upload"]');

      if (!publishElements && !uploadElements && !uploadBtn) {
        // If we don't see publish page elements, might be redirected to login
        const url = page.url();
        if (url.includes("login") || url.includes("signin")) {
          throw new Error("小红书 not logged in");
        }
      }
    } catch (error) {
      if ((error as Error).message.includes("not logged in")) {
        throw error;
      }
      // If other error, continue and let subsequent steps handle
    }
  }

  private async stepSelectImageTextOption(page: Page): Promise<void> {
    try {
      // Try to find and click "上传图文" (upload image+text) option
      const imageTextOption = await page.$('text="上传图文"');
      if (imageTextOption) {
        await imageTextOption.click();
        await page.waitForTimeout(1000);
        return;
      }

      // Alternative: look for radio or tab with image+text
      const uploadTabs = await page.$$('[class*="tab"], [class*="type"], [role="tab"]');
      for (const tab of uploadTabs) {
        const text = await tab.textContent();
        if (text && (text.includes("图文") || text.includes("图片"))) {
          await tab.click();
          await page.waitForTimeout(1000);
          return;
        }
      }

      // If already on image upload page, we might see upload button directly
      const uploadBtn = await page.$('text="上传图片"');
      if (uploadBtn) {
        // Already on image upload mode
        return;
      }
    } catch (error) {
      throw new Error(`Step: Select image+text option - ${(error as Error).message}`);
    }
  }

  private async stepUploadImage(page: Page, imagePath: string): Promise<void> {
    try {
      // Try multiple selectors for file input
      const inputSelectors = [
        'input[type="file"]',
        '[class*="upload"] input[type="file"]',
        '[class*="file"] input',
        'input[accept*="image"]',
      ];

      let fileInput: ElementHandle<SVGElement | HTMLElement> | null = null;

      for (const selector of inputSelectors) {
        fileInput = await page.$(selector);
        if (fileInput) break;
      }

      if (fileInput) {
        await fileInput.setInputFiles(imagePath);
      } else {
        // Try clicking upload area first to trigger file input
        const uploadArea = await page.$('[class*="upload"], [class*="dropzone"], [class*="area"]');
        if (uploadArea) {
          await uploadArea.click();
          await page.waitForTimeout(1000);

          // Retry finding file input
          for (const selector of inputSelectors) {
            fileInput = await page.$(selector);
            if (fileInput) {
              await fileInput.setInputFiles(imagePath);
              break;
            }
          }
        }
      }

      if (!fileInput) {
        throw new Error("Could not find file upload input");
      }

      // Wait for upload to start
      await page.waitForTimeout(2000);
    } catch (error) {
      throw new Error(`Step: Upload image - ${(error as Error).message}`);
    }
  }

  private async stepWaitForImageUpload(page: Page): Promise<void> {
    try {
      // Wait for thumbnail to appear (indicates upload complete)
      const thumbnailSelectors = [
        '[class*="thumbnail"]',
        '[class*="preview"]',
        '[class*="image"] img',
        'img[src*="xiaohongshu"]',
        'img[alt*="preview"]',
        '[class*="uploaded"]',
      ];

      let found = false;
      const startTime = Date.now();
      const timeout = 60000;

      while (Date.now() - startTime < timeout) {
        for (const selector of thumbnailSelectors) {
          const element = await page.$(selector);
          if (element) {
            const visible = await element.isVisible().catch(() => false);
            if (visible) {
              found = true;
              break;
            }
          }
        }

        if (found) {
          await page.waitForTimeout(1000); // Extra wait for processing
          return;
        }

        await page.waitForTimeout(1000);
      }

      throw new Error("Image upload timeout - thumbnail not found after 60s");
    } catch (error) {
      if ((error as Error).message.includes("timeout")) {
        throw error;
      }
      throw new Error(`Step: Wait for image upload - ${(error as Error).message}`);
    }
  }

  private async stepFillTitle(page: Page, copyText: string): Promise<void> {
    try {
      // Extract first line, max 20 chars
      const lines = copyText.split("\n").filter((line) => line.trim());
      const firstLine = lines[0] || "";
      const title = firstLine.slice(0, 20);

      // Find title input
      const titleSelectors = [
        'input[placeholder*="标题"]',
        'input[placeholder*="title"]',
        '[class*="title"] input',
        'input[type="text"]:first-of-type',
        '[class*="input-title"]',
      ];

      let titleInput: ElementHandle<SVGElement | HTMLElement> | null = null;

      for (const selector of titleSelectors) {
        titleInput = await page.$(selector);
        if (titleInput) {
          const visible = await titleInput.isVisible().catch(() => false);
          if (visible) break;
        }
      }

      if (titleInput) {
        await titleInput.fill(title);
      } else {
        // Try contenteditable approach
        const editableTitle = await page.$('[contenteditable="true"][class*="title"]');
        if (editableTitle) {
          await editableTitle.fill(title);
        } else {
          throw new Error("Could not find title input field");
        }
      }
    } catch (error) {
      throw new Error(`Step: Fill title - ${(error as Error).message}`);
    }
  }

  private async stepFillBody(page: Page, copyText: string): Promise<void> {
    try {
      // Extract remaining lines (skip first line used as title)
      const lines = copyText.split("\n").filter((line) => line.trim());
      const bodyLines = lines.slice(1).filter((line) => !line.trim().startsWith("#"));
      const body = bodyLines.join("\n").trim();

      if (!body) {
        return; // No body content to fill
      }

      // Find content editor
      const bodySelectors = [
        '[contenteditable="true"]:not([class*="title"])',
        '[class*="content"] [contenteditable="true"]',
        '[class*="editor"] [contenteditable="true"]',
        'textarea[placeholder*="内容"]',
        'textarea[placeholder*="正文"]',
        '[class*="body"] textarea',
      ];

      let bodyInput: ElementHandle<SVGElement | HTMLElement> | null = null;

      for (const selector of bodySelectors) {
        bodyInput = await page.$(selector);
        if (bodyInput) {
          const visible = await bodyInput.isVisible().catch(() => false);
          if (visible) break;
        }
      }

      if (bodyInput) {
        // Check if it's contenteditable or textarea
        const tagName = await bodyInput.evaluate((el) => el.tagName.toLowerCase());
        if (tagName === "textarea") {
          await bodyInput.fill(body);
        } else {
          // contenteditable
          await bodyInput.fill(body);
        }
      } else {
        throw new Error("Could not find body/content input field");
      }
    } catch (error) {
      throw new Error(`Step: Fill body - ${(error as Error).message}`);
    }
  }

  private async stepAddHashtags(page: Page, copyText: string): Promise<void> {
    try {
      // Extract hashtags (lines starting with #)
      const lines = copyText.split("\n");
      const hashtags = lines
        .filter((line) => line.trim().startsWith("#"))
        .map((line) => line.trim().slice(1).split(/\s+/)[0] ?? "")
        .filter((tag) => tag.length > 0);

      if (hashtags.length === 0) {
        return; // No hashtags to add
      }

      // Find hashtag button or input
      const hashtagBtn = await page.$('text="#话题"') || await page.$('[class*="hashtag"]') || await page.$('text="#"');

      if (hashtagBtn) {
        for (const tag of hashtags) {
          await hashtagBtn.click();
          await page.waitForTimeout(500);

          // Find hashtag search input
          const hashtagInput = await page.$('[class*="search"] input') || await page.$('input[placeholder*="话题"]');
          if (hashtagInput) {
            await hashtagInput.fill(tag);
            await page.waitForTimeout(1000);

            // Click first suggestion
            const suggestion = await page.$('[class*="suggestion"]:first-child') || await page.$(`text="#${tag}"`);
            if (suggestion) {
              await suggestion.click();
              await page.waitForTimeout(500);
            }
          }
        }
      }
    } catch (error) {
      // Hashtags are optional, log but don't fail
      console.warn(`Warning: Could not add hashtags - ${(error as Error).message}`);
    }
  }

  private async stepClickPublish(page: Page): Promise<void> {
    try {
      // Find publish button
      const publishSelectors = [
        'text="发布"',
        'text="立即发布"',
        'button:has-text("发布")',
        '[class*="publish"]',
        '[class*="submit"]',
        'button[type="submit"]',
      ];

      let publishBtn: ElementHandle<SVGElement | HTMLElement> | null = null;

      for (const selector of publishSelectors) {
        publishBtn = await page.$(selector);
        if (publishBtn) {
          const visible = await publishBtn.isVisible().catch(() => false);
          if (visible) break;
        }
      }

      if (publishBtn) {
        // Check if button is enabled
        const disabled = await publishBtn.evaluate((el) => {
          return (el as HTMLButtonElement).disabled || el.getAttribute("disabled");
        });

        if (disabled) {
          throw new Error("Publish button is disabled - required fields may be missing");
        }

        await publishBtn.click();
        await page.waitForTimeout(2000);
      } else {
        throw new Error("Could not find publish button");
      }
    } catch (error) {
      throw new Error(`Step: Click publish - ${(error as Error).message}`);
    }
  }

  private async stepWaitForSuccess(page: Page): Promise<void> {
    try {
      // Wait for success indicators
      const successSelectors = [
        'text="发布成功"',
        'text="提交成功"',
        '[class*="success"]',
        '[class*="complete"]',
        'text="审核中"',
        '.ant-message-success',
      ];

      let found = false;
      const startTime = Date.now();
      const timeout = 90000;

      while (Date.now() - startTime < timeout) {
        for (const selector of successSelectors) {
          const element = await page.$(selector);
          if (element) {
            const visible = await element.isVisible().catch(() => false);
            if (visible) {
              found = true;
              break;
            }
          }
        }

        if (found) {
          return;
        }

        // Check for error messages
        const errorSelectors = ['text="发布失败"', '[class*="error"]', 'text="请重试"'];
        for (const selector of errorSelectors) {
          const errorEl = await page.$(selector);
          if (errorEl) {
            const visible = await errorEl.isVisible().catch(() => false);
            if (visible) {
              throw new Error("Publish failed - server returned error");
            }
          }
        }

        await page.waitForTimeout(1000);
      }

      throw new Error("Publish timeout - success confirmation not found after 90s");
    } catch (error) {
      if ((error as Error).message.includes("timeout") || (error as Error).message.includes("failed")) {
        throw error;
      }
      throw new Error(`Step: Wait for success - ${(error as Error).message}`);
    }
  }

  private async takeScreenshot(page: Page, filename: string): Promise<void> {
    try {
      const screenshotDir = join(this.contentDir, "screenshots");
      if (!existsSync(screenshotDir)) {
        mkdirSync(screenshotDir, { recursive: true });
      }

      const screenshotPath = join(screenshotDir, filename);
      await page.screenshot({ path: screenshotPath, fullPage: true });
    } catch (error) {
      console.warn(`Warning: Could not take screenshot - ${(error as Error).message}`);
    }
  }

  private async takeErrorScreenshot(page: Page): Promise<void> {
    await this.takeScreenshot(page, "xiaohongshu_error.png");
  }
}
