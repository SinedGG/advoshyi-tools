require("dotenv").config();

const { Telegraf } = require("telegraf");
const handleLink = require("./modules/separator");

const bot = new Telegraf(process.env.TG_TOKEN);
bot.on("text", handleLink);
bot.launch();
console.log("Advoshyi-tools is running!");
