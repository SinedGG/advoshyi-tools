const { readFile } = require("node:fs/promises");
const { setTimeout: delay } = require("node:timers/promises");

module.exports = async (chatId, video, options) => {
  const file = new Blob([await readFile(video.input.source)], { type: "video/mp4" });
  const body = new FormData();
  for (const [key, value] of Object.entries({ chat_id: chatId, ...options })) {
    body.set(key, String(value));
  }
  body.set("video", file, video.input.filename);

  const endpoint = `https://api.telegram.org/bot${process.env.TG_TOKEN}/sendVideo`;
  const upload = () => fetch(endpoint, {
    method: "POST",
    headers: { connection: "close" },
    body,
    signal: AbortSignal.timeout(120_000),
    redirect: "error",
  });

  let response;
  try {
    response = await upload();
  } catch (error) {
    const code = error.cause?.code;
    if (code !== "ECONNRESET" && code !== "UND_ERR_SOCKET") throw error;

    console.warn(`Telegram reset the video upload (${video.size} bytes); retrying once`);
    await delay(1000);
    response = await upload();
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.ok) {
    throw new Error(`Telegram sendVideo (${response.status}): ${data?.description || "invalid response"}`);
  }
  return data.result;
};
