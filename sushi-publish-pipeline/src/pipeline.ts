#!/usr/bin/env bun
// Bun auto-loads .env from project root — no dotenv needed

import { join } from "path";
import { StatusManager } from "./status-manager";
import { TelegramNotifier } from "./telegram-notifier";
import { registerCallbacks } from "./telegram-callback-handler";
import { AdsPowerClient } from "./adspower-client";
import { parseCopy } from "./copy-parser";
import type { Platform } from "./types/status";

const sm = new StatusManager();
const CONTENT_DIR = process.env.SUSHI_CONTENT_DIR ?? `${process.env.HOME}/neo的商业/07-内容发布/寿司`;

// ──────────────────────────────────────────────
// AdsPower profile map (from .env)
// ──────────────────────────────────────────────
const PROFILE_MAP: Record<Platform, string | undefined> = {
  facebook:     process.env.ADSPOWER_PROFILE_FACEBOOK,
  instagram:    process.env.ADSPOWER_PROFILE_INSTAGRAM,
  tiktok:       process.env.ADSPOWER_PROFILE_TIKTOK,
  xiaohongshu:  process.env.ADSPOWER_PROFILE_XIAOHONGSHU,
};

// ──────────────────────────────────────────────
// Publisher factory
// ──────────────────────────────────────────────
async function runPublisher(
  platform: Platform,
  wsEndpoint: string,
  contentDir: string
): Promise<void> {
  const copyText = parseCopy(new Date().toISOString().slice(0, 10), platform).text;
  const imageFile =
    platform === "facebook"
      ? join(contentDir, "img_facebook_1x1.png")
      : join(contentDir, "img_tiktok_2x3.png");

  switch (platform) {
    case "facebook": {
      const { FacebookPublisher } = await import("./publishers/facebook");
      await new FacebookPublisher(wsEndpoint, contentDir).publish(copyText, imageFile);
      break;
    }
    case "instagram": {
      const { InstagramPublisher } = await import("./publishers/instagram");
      await new InstagramPublisher(wsEndpoint, contentDir).publish(copyText, imageFile);
      break;
    }
    case "tiktok": {
      const { TikTokPublisher } = await import("./publishers/tiktok");
      await new TikTokPublisher(wsEndpoint, contentDir).publish(copyText, imageFile);
      break;
    }
    case "xiaohongshu": {
      const { XiaohongshuPublisher } = await import("./publishers/xiaohongshu");
      await new XiaohongshuPublisher(wsEndpoint, contentDir).publish(copyText, imageFile);
      break;
    }
  }
}

// ──────────────────────────────────────────────
// Commands
// ──────────────────────────────────────────────
async function cmdNotify(date: string) {
  console.log(`[pipeline] notify ${date}`);
  const notifier = new TelegramNotifier();

  let status;
  try {
    status = sm.read(date);
  } catch {
    sm.update(date, {
      date,
      business: "寿司",
      review_state: "pending_review",
      posted_platforms: [],
      files: [],
      last_updated: new Date().toISOString(),
    });
    status = sm.read(date);
  }

  await notifier.sendDailyReview(date, status);
  console.log(`[pipeline] review notification sent for ${date}`);
}

async function cmdPublish(date: string) {
  console.log(`[pipeline] publish ${date}`);
  const status = sm.read(date);

  if (status.review_state !== "approved") {
    console.log(`[pipeline] skipping — review_state is "${status.review_state}", not "approved"`);
    return;
  }

  const platforms = status.approved_platforms ?? [];
  if (platforms.length === 0) {
    console.log(`[pipeline] no approved_platforms in status.json`);
    return;
  }

  const adspower = new AdsPowerClient();
  const contentDir = join(CONTENT_DIR, date);
  const results: Record<string, "ok" | "fail" | "skip"> = {};
  const startTime = Date.now();

  // Mark as publishing
  sm.update(date, { review_state: "publishing" });

  for (const platform of platforms) {
    const profileId = PROFILE_MAP[platform];
    if (!profileId) {
      console.warn(`[pipeline] ADSPOWER_PROFILE_${platform.toUpperCase()} not set — skipping`);
      results[platform] = "skip";
      continue;
    }

    let wsEndpoint: string | undefined;
    try {
      console.log(`[pipeline] starting AdsPower profile for ${platform} (${profileId})`);
      const { wsEndpoint: ws } = await adspower.startProfile(profileId);
      wsEndpoint = ws;

      await runPublisher(platform, wsEndpoint, contentDir);
      results[platform] = "ok";
      console.log(`[pipeline] ✓ ${platform} published`);

      // Inter-platform delay 30–90s (anti-detection)
      if (platforms.indexOf(platform) < platforms.length - 1) {
        const delay = Math.floor(Math.random() * 60000 + 30000);
        console.log(`[pipeline] waiting ${Math.round(delay / 1000)}s before next platform…`);
        await new Promise((r) => setTimeout(r, delay));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[pipeline] ✗ ${platform} failed: ${msg}`);
      results[platform] = "fail";
    } finally {
      if (wsEndpoint) {
        await adspower.stopProfile(profileId).catch(() => {});
      }
    }
  }

  // Update final state
  const posted = (Object.entries(results)
    .filter(([, r]) => r === "ok")
    .map(([p]) => p)) as Platform[];

  const failed = Object.values(results).filter((r) => r === "fail").length;
  const finalState =
    posted.length === platforms.length
      ? "posted"
      : posted.length > 0
      ? "partial"
      : "failed";

  sm.update(date, {
    review_state: finalState,
    posted_platforms: posted,
    publish_errors: Object.fromEntries(
      Object.entries(results)
        .filter(([, r]) => r === "fail")
        .map(([p]) => [p, "see logs"])
    ),
  });

  const notifier = new TelegramNotifier();
  await notifier.sendPublishResult(date, results, Date.now() - startTime);
  console.log(`[pipeline] done — state: ${finalState}, posted: ${posted.join(", ") || "none"}`);
}

async function cmdDaily() {
  console.log("[pipeline] daily scan...");
  const pending = sm.listPending();
  if (pending.length === 0) {
    console.log("[pipeline] no pending items");
    return;
  }
  for (const s of pending) {
    await cmdNotify(s.date);
  }
  console.log(`[pipeline] notified ${pending.length} items`);
}

async function cmdBot() {
  console.log("[pipeline] starting bot (long polling)...");
  const notifier = new TelegramNotifier();
  const bot = notifier.getBot();
  registerCallbacks(bot);
  bot.catch((err) => console.error("[bot] error:", err));
  await bot.start();
}

// ──────────────────────────────────────────────
// CLI entry
// ──────────────────────────────────────────────
const args = process.argv.slice(2);
const cmd = args[0];

if (cmd === "--notify" && args[1]) {
  await cmdNotify(args[1]);
} else if (cmd === "--publish" && args[1]) {
  await cmdPublish(args[1]);
} else if (cmd === "--daily") {
  await cmdDaily();
} else if (cmd === "--bot") {
  await cmdBot();
} else {
  console.log(`Usage:
  bun run src/pipeline.ts --notify YYYY-MM-DD    # send review notification
  bun run src/pipeline.ts --publish YYYY-MM-DD   # publish approved content via AdsPower
  bun run src/pipeline.ts --daily                # scan pending and notify all
  bun run src/pipeline.ts --bot                  # start callback listener`);
}
