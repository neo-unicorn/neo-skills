import { Bot, InputFile } from "grammy";
import { existsSync } from "fs";
import { join } from "path";
import { parseCopy } from "./copy-parser";
import type { Status } from "./types/status";

const CONTENT_DIR =
  process.env.SUSHI_CONTENT_DIR ||
  `${process.env.HOME}/neo的商业/07-内容发布/寿司`;

export class TelegramNotifier {
  private bot: Bot;
  private chatId: string;

  constructor() {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!token) throw new Error("TELEGRAM_BOT_TOKEN not set");
    if (!chatId) throw new Error("TELEGRAM_CHAT_ID not set");
    this.bot = new Bot(token);
    this.chatId = chatId;
  }

  async sendDailyReview(date: string, status: Status): Promise<void> {
    const dir = join(CONTENT_DIR, date);

    // Parse copy texts
    let b2cText = "(no copy found)";
    let b2bText = "(no copy found)";
    try {
      const b2c = parseCopy(date, "instagram");
      b2cText = b2c.text.slice(0, 800);
    } catch {}
    try {
      const b2b = parseCopy(date, "facebook");
      b2bText = b2b.text.slice(0, 800);
    } catch {}

    const caption =
      `📅 *${date} · 虹の寿司*\n\n` +
      `📱 *B2C (TikTok/IG)*\n${b2cText}\n\n` +
      `📢 *B2B (Facebook)*\n${b2bText}`;

    const keyboard = {
      inline_keyboard: [
        [
          { text: "✅ 全部批准", callback_data: `approve_all:${date}` },
          { text: "❌ 全部跳过", callback_data: `skip_all:${date}` },
        ],
        [
          { text: "✅ 仅B2C", callback_data: `approve_b2c:${date}` },
          { text: "✅ 仅B2B", callback_data: `approve_b2b:${date}` },
        ],
      ],
    };

    // Try to send with image if available
    const imgPaths = [
      join(dir, "img_tiktok_2x3.png"),
      join(dir, "img_facebook_1x1.png"),
    ];
    const imgPath = imgPaths.find((p) => existsSync(p));

    if (imgPath) {
      await this.bot.api.sendPhoto(this.chatId, new InputFile(imgPath), {
        caption: caption.slice(0, 1024),
        parse_mode: "Markdown",
        reply_markup: keyboard,
      });
    } else {
      await this.bot.api.sendMessage(this.chatId, caption, {
        parse_mode: "Markdown",
        reply_markup: keyboard,
      });
    }
  }

  async sendPublishResult(
    date: string,
    results: Record<string, "ok" | "fail" | "skip">,
    elapsed: number
  ): Promise<void> {
    const icons = { ok: "✓", fail: "✗", skip: "-" };
    const lines = Object.entries(results)
      .map(([p, r]) => `${icons[r]} ${p.padEnd(14)} ${r === "fail" ? "(失败，需手动)" : ""}`)
      .join("\n");

    const msg =
      `✅ *${date} 发布完成*\n\n` +
      `\`\`\`\n${lines}\n\`\`\`\n\n` +
      `耗时：${Math.round(elapsed / 1000)}秒`;

    await this.bot.api.sendMessage(this.chatId, msg, { parse_mode: "Markdown" });
  }

  async sendAlert(message: string): Promise<void> {
    await this.bot.api.sendMessage(
      this.chatId,
      `⚠️ *告警*\n${message}`,
      { parse_mode: "Markdown" }
    );
  }

  getBot(): Bot {
    return this.bot;
  }
}
