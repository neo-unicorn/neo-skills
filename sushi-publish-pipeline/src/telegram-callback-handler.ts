import type { Bot } from "grammy";
import { StatusManager } from "./status-manager";
import type { Platform } from "./types/status";

const ALL_PLATFORMS: Platform[] = ["facebook", "instagram", "tiktok", "xiaohongshu"];
const B2C_PLATFORMS: Platform[] = ["instagram", "tiktok", "xiaohongshu"];
const B2B_PLATFORMS: Platform[] = ["facebook"];

export function registerCallbacks(bot: Bot): void {
  const sm = new StatusManager();

  bot.on("callback_query:data", async (ctx) => {
    const data = ctx.callbackQuery.data;
    const userId = String(ctx.from?.id ?? "unknown");

    // Format: action:date  e.g. approve_all:2026-03-15
    const [action, date] = data.split(":");
    if (!date || !action) return;

    let responseText: string;

    try {
      switch (action) {
        case "approve_all":
          sm.update(date, {
            review_state: "approved",
            approved_platforms: ALL_PLATFORMS,
            approved_by: userId,
            approved_at: new Date().toISOString(),
          });
          responseText = `✅ ${date} 全部批准，待发布`;
          break;

        case "skip_all":
          sm.update(date, {
            review_state: "skipped",
            approved_by: userId,
            approved_at: new Date().toISOString(),
          });
          responseText = `⏭️ ${date} 已跳过`;
          break;

        case "approve_b2c":
          sm.update(date, {
            review_state: "approved",
            approved_platforms: B2C_PLATFORMS,
            approved_by: userId,
            approved_at: new Date().toISOString(),
          });
          responseText = `✅ ${date} 仅B2C批准 (IG/TikTok/小红书)`;
          break;

        case "approve_b2b":
          sm.update(date, {
            review_state: "approved",
            approved_platforms: B2B_PLATFORMS,
            approved_by: userId,
            approved_at: new Date().toISOString(),
          });
          responseText = `✅ ${date} 仅B2B批准 (Facebook)`;
          break;

        default:
          await ctx.answerCallbackQuery({ text: "未知操作" });
          return;
      }

      // Remove inline keyboard from original message (ignore if already removed)
      try {
        await ctx.editMessageReplyMarkup({ reply_markup: undefined });
      } catch {}
      // answerCallbackQuery text max 200 chars
      await ctx.answerCallbackQuery({ text: responseText.slice(0, 200) });
      await ctx.reply(responseText);

      console.log(`[callback] ${action} ${date} by ${userId}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await ctx.answerCallbackQuery({ text: `错误: ${msg}`.slice(0, 200) });
      console.error(`[callback] error:`, err);
    }
  });
}
