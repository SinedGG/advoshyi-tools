const { execFile } = require("node:child_process");
const { mkdir, mkdtemp, rm, stat } = require("node:fs/promises");
const { join } = require("node:path");
const { promisify } = require("node:util");

const run = promisify(execFile);
const MAX_VIDEO_BYTES = 50_000_000;
const DOWNLOADS_DIRECTORY = join(__dirname, "..", "..", "downloads");

module.exports = async (url, filename) => {
  await mkdir(DOWNLOADS_DIRECTORY, { recursive: true });
  const directory = await mkdtemp(join(DOWNLOADS_DIRECTORY, "video-"));
  const source = join(directory, filename);
  const cleanup = () => rm(directory, { recursive: true, force: true });

  try {
    await run(
      process.env.YT_DLP_PATH || "yt-dlp",
      [
        "--ignore-config",
        "--no-playlist",
        "--no-progress",
        "--format", "b[ext=mp4]",
        "--max-filesize", String(MAX_VIDEO_BYTES),
        "--output", source,
        "--", url,
      ],
      { timeout: 120_000 }
    );

    const file = await stat(source).catch((error) => {
      if (error.code !== "ENOENT") throw error;
      throw new Error("no MP4 produced (the video may exceed Telegram's size limit)");
    });
    if (!file.size || file.size > MAX_VIDEO_BYTES) {
      throw new Error("MP4 is empty or exceeds Telegram's size limit");
    }

    return { input: { source, filename }, size: file.size, cleanup };
  } catch (error) {
    await cleanup().catch(console.error);
    if (error.code === "ENOENT" && error.syscall?.startsWith("spawn")) {
      throw new Error("yt-dlp not found; install it or set YT_DLP_PATH");
    }
    throw new Error(`Download failed (${filename}): ${error.stderr?.trim() || error.message}`);
  }
};
