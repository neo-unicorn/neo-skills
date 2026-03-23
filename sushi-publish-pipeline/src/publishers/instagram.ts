import { mkdirSync } from "fs";
import { chromium, type Page, type Browser } from "playwright";

export class InstagramPublisher {
  private wsEndpoint: string;
  private contentDir: string;

  constructor(wsEndpoint: string, contentDir: string) {
    this.wsEndpoint = wsEndpoint;
    this.contentDir = contentDir;
  }

  async publish(copyText: string, imagePath: string): Promise<void> {
    const screenshotDir = `${this.contentDir}/screenshots`;
    const successScreenshot = `${screenshotDir}/instagram.png`;
    const errorScreenshot = `${screenshotDir}/instagram_error.png`;

    // Ensure screenshot directory exists before any Bun.write calls
    mkdirSync(screenshotDir, { recursive: true });

    let browser: Browser | undefined;
    let page: Page | undefined;

    try {
      // Step 1: Connect via CDP
      browser = await chromium.connectOverCDP(this.wsEndpoint);
      const context = browser.contexts()[0] || (await browser.newContext());
      page = context.pages()[0] || (await context.newPage());

      // Step 2: Navigate to Instagram
      await page.goto("https://www.instagram.com", { waitUntil: "networkidle" });

      // Dismiss any "Get the app" dialogs if present
      await this.dismissMobilePrompts(page);

      // Step 3: Check logged in
      const isLoggedIn = await this.checkLoggedIn(page);
      if (!isLoggedIn) {
        throw new Error("Instagram not logged in");
      }

      // Step 4: Click "New post" button
      await this.clickNewPost(page);

      // Step 5: Upload image
      await this.uploadImage(page, imagePath);

      // Step 6: Click through crop/filter screens (usually 2x)
      await this.clickNextThroughFilters(page);

      // Step 7: Add caption
      await this.addCaption(page, copyText);

      // Step 8: Click Share
      await this.clickShare(page);

      // Step 9: Wait for success (up to 90s)
      await this.waitForSuccess(page);

      // Step 10: Screenshot success
      await Bun.write(
        successScreenshot,
        await page.screenshot({ fullPage: true })
      );
    } catch (error) {
      // Error handling: screenshot on failure
      if (page) {
        try {
          await Bun.write(
            errorScreenshot,
            await page.screenshot({ fullPage: true })
          );
        } catch {
          // Ignore screenshot errors during error handling
        }
      }
      throw error;
    } finally {
      // Cleanup
      if (browser) {
        await browser.close();
      }
    }
  }

  private async dismissMobilePrompts(page: Page): Promise<void> {
    const dismissSelectors = [
      'button:has-text("Not Now")',
      'button:has-text("Not now")',
      'button:has-text("Ignore")',
      'button:has-text("Cancel")',
      '[role="button"]:has-text("Not Now")',
    ];

    for (const selector of dismissSelectors) {
      try {
        const button = page.locator(selector).first();
        if (await button.isVisible({ timeout: 1000 }).catch(() => false)) {
          await button.click();
          await page.waitForTimeout(500);
        }
      } catch {
        // Ignore if not found
      }
    }
  }

  private async checkLoggedIn(page: Page): Promise<boolean> {
    // Check for login form indicators
    const loginSelectors = [
      'input[name="username"]',
      'input[name="password"]',
      'button[type="submit"]:has-text("Log in")',
      'button[type="submit"]:has-text("Log In")',
      'a[href="/accounts/login/"]',
    ];

    for (const selector of loginSelectors) {
      const isLoginFormVisible = await page
        .locator(selector)
        .first()
        .isVisible({ timeout: 2000 })
        .catch(() => false);
      if (isLoginFormVisible) {
        return false;
      }
    }

    // Check for logged-in indicators
    const loggedInSelectors = [
      '[aria-label="New post"]',
      'svg[aria-label="New post"]',
      'a[href="/create/style/"]',
      'a[href="/direct/inbox/"]',
      '[role="navigation"]',
    ];

    for (const selector of loggedInSelectors) {
      const isLoggedInIndicatorVisible = await page
        .locator(selector)
        .first()
        .isVisible({ timeout: 2000 })
        .catch(() => false);
      if (isLoggedInIndicatorVisible) {
        return true;
      }
    }

    return false;
  }

  private async clickNewPost(page: Page): Promise<void> {
    const newPostSelectors = [
      '[aria-label="New post"]',
      'svg[aria-label="New post"]',
      'a[href="/create/style/"]',
      'button:has-text("Create")',
      '[role="button"]:has-text("Create")',
    ];

    let clicked = false;
    for (const selector of newPostSelectors) {
      try {
        const button = page.locator(selector).first();
        if (await button.isVisible({ timeout: 2000 }).catch(() => false)) {
          await button.click();
          clicked = true;
          break;
        }
      } catch {
        // Try next selector
      }
    }

    if (!clicked) {
      throw new Error("Could not find 'New post' button");
    }

    // Wait for file picker dialog to appear
    await page.waitForTimeout(2000);
  }

  private async uploadImage(page: Page, imagePath: string): Promise<void> {
    // Look for file input
    const fileInputSelectors = [
      'input[type="file"]',
      'input[accept="image/jpeg,image/png,image/heic,image/heif"]',
      'input[accept*="image"]',
    ];

    let fileInput: ReturnType<typeof page.locator> | null = null;

    for (const selector of fileInputSelectors) {
      try {
        const input = page.locator(selector).first();
        if (await input.isVisible({ timeout: 1000 }).catch(() => false)) {
          fileInput = input;
          break;
        }
      } catch {
        // Try next selector
      }
    }

    if (!fileInput) {
      // Sometimes the input is hidden, try to find it anyway
      fileInput = page.locator('input[type="file"]').first();
    }

    await fileInput.setInputFiles(imagePath);

    // Wait for image to be processed and loaded
    await page.waitForTimeout(3000);

    // Wait for "Next" or "Open" button to appear (indicates upload success)
    await page
      .locator('button:has-text("Next"), button:has-text("Open")')
      .first()
      .waitFor({ timeout: 15000 })
      .catch(() => {
        // Continue anyway, as the dialog might have different text
      });
  }

  private async clickNextThroughFilters(page: Page): Promise<void> {
    // Click "Next" through crop and filter screens (usually 2 times)
    const maxNextClicks = 3;

    for (let i = 0; i < maxNextClicks; i++) {
      try {
        // Look for Next button
        const nextButton = page
          .locator(
            'button:has-text("Next"), button:has-text("Next >"), div:has-text("Next")[role="button"]'
          )
          .first();

        if (await nextButton.isVisible({ timeout: 3000 }).catch(() => false)) {
          await nextButton.click();
          await page.waitForTimeout(1500);
        } else {
          // Check if we're already at the caption screen
          const captionTextarea = await page
            .locator(
              'textarea[aria-label="Write a caption..."], textarea[placeholder*="caption"], textarea[placeholder*="Write"], [contenteditable="true"]'
            )
            .first()
            .isVisible({ timeout: 2000 })
            .catch(() => false);

          if (captionTextarea) {
            break;
          }
        }
      } catch {
        // Check if we're on the caption screen
        break;
      }
    }
  }

  private async addCaption(page: Page, copyText: string): Promise<void> {
    const captionSelectors = [
      'textarea[aria-label="Write a caption..."]',
      'textarea[placeholder*="caption"]',
      'textarea[placeholder*="Write"]',
      '[contenteditable="true"]',
      'textarea',
    ];

    let captionField: ReturnType<typeof page.locator> | null = null;

    for (const selector of captionSelectors) {
      try {
        const field = page.locator(selector).first();
        if (await field.isVisible({ timeout: 3000 }).catch(() => false)) {
          captionField = field;
          break;
        }
      } catch {
        // Try next selector
      }
    }

    if (!captionField) {
      throw new Error("Could not find caption textarea");
    }

    await captionField.click();
    await captionField.fill(copyText);
    await page.waitForTimeout(500);
  }

  private async clickShare(page: Page): Promise<void> {
    const shareSelectors = [
      'button:has-text("Share")',
      'button:has-text("Post")',
      '[role="button"]:has-text("Share")',
      '[role="button"]:has-text("Post")',
    ];

    let clicked = false;
    for (const selector of shareSelectors) {
      try {
        const button = page.locator(selector).first();
        if (await button.isVisible({ timeout: 2000 }).catch(() => false)) {
          await button.click();
          clicked = true;
          break;
        }
      } catch {
        // Try next selector
      }
    }

    if (!clicked) {
      throw new Error("Could not find 'Share' button");
    }
  }

  private async waitForSuccess(page: Page): Promise<void> {
    const timeout = 90000; // 90 seconds
    const startTime = Date.now();

    const successIndicators = [
      'text="Your post has been shared."',
      'text="Posted"',
      'text="Shared"',
      'text="Success"',
      '[aria-label="Dismiss"]', // Dismiss button on success modal
      'svg[aria-label="Close"]', // Close button after posting
    ];

    const feedIndicators = [
      'a[href="/"]',
      '[aria-label="Home"]',
      '[role="navigation"]',
    ];

    while (Date.now() - startTime < timeout) {
      // Check for success message
      for (const indicator of successIndicators) {
        const isVisible = await page
          .locator(indicator)
          .first()
          .isVisible({ timeout: 1000 })
          .catch(() => false);
        if (isVisible) {
          return;
        }
      }

      // Check if we're back at the feed
      const isOnFeed = await page
        .locator(feedIndicators[0]!)
        .first()
        .isVisible({ timeout: 1000 })
        .catch(() => false);

      if (isOnFeed) {
        // Additional check: make sure we're not still on the create page
        const isStillOnCreate = await page
          .locator('button:has-text("Share"), button:has-text("Next")')
          .first()
          .isVisible({ timeout: 1000 })
          .catch(() => false);

        if (!isStillOnCreate) {
          return;
        }
      }

      // Wait a bit before checking again
      await page.waitForTimeout(2000);
    }

    throw new Error("Timeout waiting for Instagram post to complete (90s)");
  }
}
