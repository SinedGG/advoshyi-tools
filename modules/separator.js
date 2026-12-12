const downloadVideo = require("./link/download-video");
const sendVideo = require("./send-video");

const INSTAGRAM_REEL = /https?:\/\/(?:www\.)?instagram\.com\/reels?\/[\w-]+\/?/i;
const TIKTOK_VIDEO = /https?:\/\/(?:[a-z0-9-]+\.)*tiktok\.com\/[^\s<>()]+/i;

module.exports = async (ctx) => {
  const { text, message_id: messageId } = ctx.message;
  const instagram = text.match(INSTAGRAM_REEL)?.[0];
  const link = instagram || text.match(TIKTOK_VIDEO)?.[0];
  if (!link) return;

  const chatId = String(ctx.chat.id);
  const source = instagram ? "Instagram" : "TikTok";
  const logPrefix = `[video ${chatId}/${messageId}] ${source}`;
  const startedAt = performance.now();

  try {
    console.info(`${logPrefix}: завантаження почалося`);
    const video = await downloadVideo(link, instagram ? "instagram.mp4" : "tiktok.mp4");

    try {
      console.info(`${logPrefix}: завантажено ${video.size} байт, відправляю в Telegram`);
      const { MAIN_CHANNEL, MEDIA_CHANNEL } = process.env;
      if (chatId === MAIN_CHANNEL || chatId === MEDIA_CHANNEL) {
        const { username, first_name: firstName } = ctx.from;
        await sendVideo(MEDIA_CHANNEL, video, {
          caption: `Надіслано - ${username ? "@" + username : firstName}\nпосилання - [клац](${link})`,
          disable_notification: true,
          parse_mode: "Markdown",
        });
      } else {
        await sendVideo(chatId, video, {
          reply_to_message_id: messageId,
          disable_notification: true,
        });
      }
      const duration = ((performance.now() - startedAt) / 1000).toFixed(1);
      console.info(`${logPrefix}: відправлено за ${duration} с`);
    } finally {
      try {
        await video.cleanup();
        console.info(`${logPrefix}: файл видалено`);
      } catch (error) {
        console.error(`${logPrefix}: не вдалося видалити файл: ${error.message}`);
      }
    }
  } catch (error) {
    console.error(`${logPrefix}: ${error.message}`, error.cause?.code || error.code || "");
  }
};
