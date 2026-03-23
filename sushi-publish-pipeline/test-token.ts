import { Bot } from "grammy";
const bot = new Bot("8507587543:AAFMpdLs_OoNr14VMg-rYR7Zm7EdsCnTwAQ");
const me = await bot.api.getMe();
console.log("Bot OK:", me.first_name, "@" + me.username);
