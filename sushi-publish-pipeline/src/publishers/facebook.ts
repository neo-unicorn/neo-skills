import { existsSync, mkdirSync } from "fs";
import { join } from "path";
import type { Browser, Locator, Page } from "playwright-core";

const OVERALL_TIMEOUT = 120000; // 120s overall
const POST_TIMEOUT = 90000; // 90s for post to appear

// ──────────────────────────────────────────────
// Exception messages (thrown as-is so caller can classify)
// ──────────────────────────────────────────────
const ERR_NOT_LOGGED_IN = "Facebook not logged in";
const ERR_ACCOUNT_RESTRICTED = "Facebook account restricted";
const ERR_GROUP_DISBANDED = "Facebook group disbanded or unavailable";
const ERR_CAPTCHA = "Facebook captcha/checkpoint detected — manual intervention required";

export class FacebookPublisher {
  private wsEndpoint: string;
  private contentDir: string;

  constructor(wsEndpoint: string, contentDir: string) {
    this.wsEndpoint = wsEndpoint;
    this.contentDir = contentDir;
  }

  async publish(copyText: string, imagePath: string): Promise<void> {
    const { chromium } = await import("playwright-core");
    const startTime = Date.now();
    let browser: Browser | null = null;
    let step = "initializing";

    const checkTimeout = () => {
      if (Date.now() - startTime > OVERALL_TIMEOUT) {
        throw new Error(`Facebook publish timeout exceeded at step: ${step}`);
      }
    };

    try {
      step = "connecting to browser";
      browser = await chromium.connectOverCDP(this.wsEndpoint);

      step = "getting page";
      let context = browser.contexts()[0];
      if (!context) context = await browser.newContext();
      let page = context.pages()[0];
      if (!page) page = await context.newPage();

      step = "navigating to facebook";
      await page.goto("https://www.facebook.com", { waitUntil: "networkidle" });
      checkTimeout();

      step = "checking login";
      if (await this.isLoginPage(page)) throw new Error(ERR_NOT_LOGGED_IN);

      // ── Anti-detection: simulate reading the feed for ~10s ──
      step = "simulating feed browsing";
      await this.simulateScrolling(page, 10000);
      await this.randomDelay(1000, 2000);
      checkTimeout();

      // ── Check for exceptions BEFORE composing ──
      step = "checking for exceptions";
      await this.checkForExceptions(page);
      checkTimeout();

      step = "opening post composer";
      await this.openPostComposer(page);
      await this.randomDelay(800, 1500);
      checkTimeout();

      step = "typing post text";
      await this.typeHumanLike(page, copyText);
      await this.randomDelay(500, 1200);
      checkTimeout();

      if (imagePath && existsSync(imagePath)) {
        step = "uploading image";
        await this.uploadImage(page, imagePath);
        await this.randomDelay(1000, 2000);
        checkTimeout();
      }

      // ── Check for exceptions again after composing ──
      step = "pre-publish exception check";
      await this.checkForExceptions(page);

      step = "clicking post button";
      await this.clickPostButton(page);

      step = "waiting for publish confirmation";
      await this.waitForSuccess(page);
      checkTimeout();

      step = "taking screenshot";
      await this.takeScreenshot(page, "facebook.png");

      await page.close();

    } catch (error) {
      if (browser) {
        try {
          const ctx = browser.contexts()[0];
          if (ctx) {
            const pg = ctx.pages()[0];
            if (pg) await this.takeErrorScreenshot(pg);
          }
        } catch { /* ignore */ }
      }
      const msg = error instanceof Error ? error.message : String(error);
      // Re-throw exception sentinel errors without wrapping
      if (
        msg === ERR_NOT_LOGGED_IN ||
        msg === ERR_ACCOUNT_RESTRICTED ||
        msg === ERR_GROUP_DISBANDED ||
        msg === ERR_CAPTCHA
      ) throw error;
      throw new Error(`Facebook publish failed at step "${step}": ${msg}`);
    } finally {
      if (browser) await browser.close();
    }
  }

  // ══════════════════════════════════════════════════════════════
  // Anti-detection helpers
  // ══════════════════════════════════════════════════════════════

  /** Random delay in [min, max] ms — simulates human reaction time */
  private randomDelay(min = 500, max = 1500): Promise<void> {
    const ms = Math.floor(Math.random() * (max - min) + min);
    return new Promise((r) => setTimeout(r, ms));
  }

  /**
   * Simulate a human scrolling through the feed.
   * Mostly scrolls down, occasionally back up.
   */
  private async simulateScrolling(page: Page, durationMs = 10000): Promise<void> {
    const end = Date.now() + durationMs;
    while (Date.now() < end) {
      // 70% chance scroll down, 30% chance scroll up
      const direction = Math.random() > 0.3 ? 1 : -1;
      const distance = Math.floor(Math.random() * 400 + 80) * direction;
      await page.mouse.wheel(0, distance);
      // Pause 0.8–2.5s between scrolls
      await this.randomDelay(800, 2500);
    }
  }

  /**
   * Type text character-by-character at human-like speed.
   * Newlines are sent as Shift+Enter (Facebook composer convention).
   */
  private async typeHumanLike(page: Page, text: string): Promise<void> {
    // Click into the active / focused editable area
    await page.keyboard.press("Tab"); // ensure focus lands somewhere editable
    await this.randomDelay(200, 400);

    for (const char of text) {
      if (char === "\n") {
        await page.keyboard.press("Shift+Enter");
      } else {
        await page.keyboard.type(char, {
          // Base 60–160 ms per character, with occasional "thinking" pauses
          delay: Math.floor(Math.random() * 100 + 60),
        });
      }
      // Every ~20 chars, pause briefly as if re-reading
      if (Math.random() < 0.05) {
        await this.randomDelay(400, 1200);
      }
    }
  }

  // ══════════════════════════════════════════════════════════════
  // Exception detection
  // ══════════════════════════════════════════════════════════════

  /**
   * Detect and throw on account restrictions, disbanded groups,
   * or captcha/checkpoint challenges.
   */
  private async checkForExceptions(page: Page): Promise<void> {
    const bodyText = await page.evaluate(() => document.body.innerText).catch(() => "");

    // ── Slider / Checkpoint / CAPTCHA ──
    const captchaSelectors = [
      '[id*="captcha" i]',
      '[class*="captcha" i]',
      'iframe[src*="recaptcha"]',
      '[aria-label*="verification" i]',
      '[class*="checkpoint" i]',
      '[data-testid*="checkpoint"]',
      // Facebook's security checkpoint URL
    ];
    const url = page.url();
    if (url.includes("/checkpoint/") || url.includes("/login/checkpoint")) {
      throw new Error(ERR_CAPTCHA);
    }
    for (const sel of captchaSelectors) {
      const el = await page.$(sel).catch(() => null);
      if (el && await el.isVisible().catch(() => false)) {
        throw new Error(ERR_CAPTCHA);
      }
    }

    // ── Account temporarily restricted / blocked ──
    const restrictedPhrases = [
      "temporarily restricted",
      "temporarily blocked",
      "your account has been disabled",
      "you're temporarily blocked",
      "we've restricted certain activity",
      "you can't use this feature right now",
    ];
    for (const phrase of restrictedPhrases) {
      if (bodyText.toLowerCase().includes(phrase)) {
        throw new Error(ERR_ACCOUNT_RESTRICTED);
      }
    }

    // ── Group disbanded / unavailable ──
    const disbandedPhrases = [
      "this group no longer exists",
      "this content isn't available",
      "this content is no longer available",
      "group has been archived",
      "group isn't available",
    ];
    for (const phrase of disbandedPhrases) {
      if (bodyText.toLowerCase().includes(phrase)) {
        throw new Error(ERR_GROUP_DISBANDED);
      }
    }
  }

  // ══════════════════════════════════════════════════════════════
  // Core publishing steps
  // ══════════════════════════════════════════════════════════════

  private async isLoginPage(page: Page): Promise<boolean> {
    for (const sel of [
      '[data-testid="royal_login_button"]',
      'input[name="email"]',
      'input[name="pass"]',
      '[id="login_form"]',
    ]) {
      const el = await page.$(sel).catch(() => null);
      if (el && await el.isVisible().catch(() => false)) return true;
    }
    return false;
  }

  private async openPostComposer(page: Page): Promise<void> {
    const selectors: string[] = [
      '[data-testid="status-attachment-mentions-input"]',
      '[aria-label*="mind" i]',
      '[aria-placeholder*="mind" i]',
      '[role="button"][aria-label*="Create post" i]',
      '[role="button"][aria-label*="Create a post" i]',
    ];

    for (const sel of selectors) {
      try {
        const el = page.locator(sel).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          await el.click();
          await this.randomDelay(600, 1200);
          return;
        }
      } catch { /* try next */ }
    }
    throw new Error("Could not find post input box");
  }

  private async uploadImage(page: Page, imagePath: string): Promise<void> {
    const photoButtonSelectors: string[] = [
      '[aria-label*="photo" i]',
      '[aria-label*="video" i]',
      '[data-testid="media-attachment"]',
      'div[role="button"]:has-text("Photo/video")',
      'div[role="button"]:has-text("Add Photos/Video")',
    ];

    for (const sel of photoButtonSelectors) {
      try {
        const el = page.locator(sel).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          await el.click();
          await this.randomDelay(800, 1500);
          break;
        }
      } catch { /* try next */ }
    }

    // Wait for file input to appear
    const fileInputSels = [
      'input[type="file"][accept*="image"]',
      'input[type="file"]',
    ];

    let fileInput: Locator | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      for (const sel of fileInputSels) {
        const inp = page.locator(sel).first();
        if ((await inp.count().catch(() => 0)) > 0) {
          fileInput = inp;
          break;
        }
      }
      if (fileInput) break;
      await this.randomDelay(1500, 2500);
    }

    if (!fileInput) throw new Error("Could not find file upload input");
    await fileInput.setInputFiles(imagePath);
    await this.randomDelay(2000, 4000); // wait for preview render
  }

  private async clickPostButton(page: Page): Promise<void> {
    const selectors: string[] = [
      '[aria-label="Post"]',
      '[aria-label="Publish"]',
      '[data-testid="react-composer-post-button"]',
      'div[role="button"]:has-text("Post")',
      'span:has-text("Post")',
    ];

    await this.randomDelay(500, 1000); // brief pause before clicking

    for (const sel of selectors) {
      try {
        const el = page.locator(sel).filter({ hasText: /^(Post|Publish)$/i }).first();
        if (
          await el.isVisible({ timeout: 2000 }).catch(() => false) &&
          await el.isEnabled().catch(() => false)
        ) {
          await el.click();
          return;
        }
      } catch { /* try next */ }
    }

    for (const sel of selectors) {
      try {
        const el = page.locator(sel).first();
        if (
          await el.isVisible({ timeout: 2000 }).catch(() => false) &&
          await el.isEnabled().catch(() => false)
        ) {
          await el.click();
          return;
        }
      } catch { /* try next */ }
    }

    throw new Error("Could not find or click Post button");
  }

  private async waitForSuccess(page: Page): Promise<void> {
    const start = Date.now();
    while (Date.now() - start < POST_TIMEOUT) {
      // Check for captcha that may appear post-submit
      await this.checkForExceptions(page);

      // Composer gone = post submitted
      const composerVisible = await page
        .locator('[role="dialog"]')
        .first()
        .isVisible({ timeout: 500 })
        .catch(() => false);
      if (!composerVisible) return;

      // Or: post appears in feed
      const feedPost = await page
        .locator('[data-testid="story"]')
        .first()
        .isVisible({ timeout: 500 })
        .catch(() => false);
      if (feedPost) return;

      await this.randomDelay(800, 1200);
    }
    throw new Error("Post did not publish within timeout");
  }

  // ══════════════════════════════════════════════════════════════
  // Screenshots
  // ══════════════════════════════════════════════════════════════

  private async takeScreenshot(page: Page, filename: string): Promise<void> {
    const dir = join(this.contentDir, "screenshots");
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    await page.screenshot({ path: join(dir, filename), fullPage: false });
  }

  private async takeErrorScreenshot(page: Page): Promise<void> {
    await this.takeScreenshot(page, "facebook_error.png");
  }
}
