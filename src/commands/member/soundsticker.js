import {
  BOT_NAME,
  SOUND_STICKER_MAX_BYTES,
  SOUND_STICKER_MAX_PARALLEL,
  SOUND_STICKER_MAX_SECONDS,
} from "../../config.js";
import { createLimiter } from "../../utils/limiter.js";
import { createLogger } from "../../utils/logger.js";
import { getFileBuffer } from "../../utils/media.js";
import { getVideoSource } from "../../utils/message.js";
import { sendSoundSticker } from "../../utils/soundSticker.js";
import { createSoundStickerFromVideo } from "../../utils/sticker.js";

const log = createLogger("cmd:sf");
const limiter = createLimiter(SOUND_STICKER_MAX_PARALLEL);

export default {
  name: "soundsticker",
  description: "Cria figurinha animada com áudio a partir de um vídeo (até 10s).",
  commands: ["soundsticker", "stickeraudio", "sf"],
  usage: "sf (envie ou cite um vídeo com áudio)",
  handle: async ({ sock, info, from, command, prefix, pushname, reply, react }) => {
    const sourceVideo = getVideoSource(info);
    if (!sourceVideo) {
      log.info("sem vídeo na mensagem/citação");
      return reply(`Envie ou cite um vídeo com áudio usando ${prefix + command}.`);
    }

    try {
      // avisos em segundo plano: não atrasam o download/conversão
      react("⏳");
      if (limiter.pending > 0) reply(`⏳ Na fila (${limiter.pending} na frente)...`).catch(() => {});

      const t0 = Date.now();
      const original = Number(sourceVideo.seconds);
      const seconds = Number.isFinite(original) && original > 0
        ? Math.min(original, SOUND_STICKER_MAX_SECONDS)
        : SOUND_STICKER_MAX_SECONDS;
      log.info(`vídeo recebido: ${original || "?"}s, ${sourceVideo.fileLength || "?"} bytes`);

      const videoBuffer = await getFileBuffer(sourceVideo, "video");
      log.info(`download ok: ${videoBuffer.length} bytes (${Date.now() - t0}ms)`);

      const t1 = Date.now();
      const { stickerBuffer, audioBuffer, seconds: finalSeconds } = await limiter.run(() =>
        createSoundStickerFromVideo(videoBuffer, { packname: BOT_NAME, author: pushname }, seconds)
      );
      log.info(
        `conversão ok: sticker ${stickerBuffer.length}B, áudio ${audioBuffer.length}B, ${finalSeconds}s (${Date.now() - t1}ms)`
      );

      if (stickerBuffer.length > SOUND_STICKER_MAX_BYTES) {
        log.warn(`sticker acima do limite: ${stickerBuffer.length}B`);
        return reply(
          `❌ A figurinha ficou pesada (${(stickerBuffer.length / 1024 / 1024).toFixed(2)}MB). Tente um vídeo mais curto.`
        );
      }

      const mode = await sendSoundSticker(sock, from, stickerBuffer, audioBuffer, {
        quote: info,
        seconds: finalSeconds,
      });
      react("✅");
      log.info(`concluído em ${((Date.now() - t0) / 1000).toFixed(1)}s (modo: ${mode})`);
    } catch (error) {
      log.error("falha ao gerar figurinha sonora:", error);
      if (String(error).includes("413")) {
        return reply("❌ O WhatsApp recusou o envio (arquivo grande). Tente um vídeo mais curto.");
      }
      await reply(`❌ Não foi possível criar a figurinha com áudio: ${String(error?.message || error).slice(0, 180)}`);
    }
  },
};
