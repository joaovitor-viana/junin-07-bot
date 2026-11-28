import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { SOUND_STICKER_MAX_BYTES, SOUND_STICKER_MAX_SECONDS, TEMP_DIR } from "../config.js";
import { runFfmpeg } from "./ffmpeg.js";
import { createLogger } from "./logger.js";

const log = createLogger("sticker");

// Da melhor qualidade para a mais leve. Pula etapas quando está muito acima do limite.
const PROFILES = [
  { fps: 12, quality: 45 },
  { fps: 10, quality: 35 },
  { fps: 8, quality: 25 },
  { fps: 6, quality: 18 },
];

const VF = (fps) =>
  `fps=${fps},scale=512:512:force_original_aspect_ratio=decrease:flags=bilinear,` +
  `pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,format=rgba`;

/** Troca/insere EXIF (pack, autor, id único) no WebP animado. Sem VP8X, devolve o original. */
export function addExif(webp, { packname, author }) {
  try {
    if (webp.toString("ascii", 0, 4) !== "RIFF" || webp.toString("ascii", 8, 12) !== "WEBP") return webp;
    if (webp.toString("ascii", 12, 16) !== "VP8X") return webp;

    const json = Buffer.from(
      JSON.stringify({
        "sticker-pack-id": crypto.randomBytes(16).toString("hex"), // único: permite salvar várias figurinhas
        "sticker-pack-name": packname,
        "sticker-pack-publisher": author,
        emojis: ["🔊"],
      }),
      "utf8"
    );
    const head = Buffer.from([
      0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
      0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00,
    ]);
    head.writeUInt32LE(json.length, 14);
    const exif = Buffer.concat([head, json]);

    const chunkHeader = Buffer.alloc(8);
    chunkHeader.write("EXIF", 0, "ascii");
    chunkHeader.writeUInt32LE(exif.length, 4);
    const padding = exif.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0);

    const body = Buffer.from(webp);
    body[20] |= 0x08;
    const result = Buffer.concat([body, chunkHeader, exif, padding]);
    result.writeUInt32LE(result.length - 8, 4);
    return result;
  } catch {
    return webp;
  }
}

async function encodeSticker({ input, out, duration, signal }) {
  let sticker;
  for (let i = 0; i < PROFILES.length; i++) {
    const { fps, quality } = PROFILES[i];
    const t = Date.now();
    await runFfmpeg(
      [
        "-t", String(duration), "-i", input, "-an", "-vf", VF(fps),
        "-c:v", "libwebp", "-lossless", "0", "-q:v", String(quality),
        "-compression_level", "1", "-loop", "0", "-f", "webp", out,
      ],
      { signal }
    );
    sticker = await fs.readFile(out);
    log.info(`tentativa ${i + 1}: fps=${fps} q=${quality} → ${Math.round(sticker.length / 1024)}KB (${Date.now() - t}ms)`);
    if (sticker.length <= SOUND_STICKER_MAX_BYTES) return sticker;

    // muito acima do limite: pula uma etapa para não perder tempo
    const ratio = sticker.length / SOUND_STICKER_MAX_BYTES;
    if (ratio > 2.2 && i < PROFILES.length - 2) i++;
  }
  return sticker; // o comando recusa se ainda estiver pesado
}

function encodeAudio({ input, out, duration, signal }) {
  return runFfmpeg(
    [
      "-t", String(duration), "-i", input, "-map", "0:a:0", "-vn", "-ac", "1", "-ar", "48000",
      "-c:a", "libopus", "-b:a", "48k", "-application", "voip", "-f", "ogg", out,
    ],
    { signal }
  );
}

/**
 * Converte um vídeo em { stickerBuffer, audioBuffer, seconds }.
 * Figurinha (WebP) e áudio (ogg/opus) são gerados EM PARALELO, direto do vídeo original.
 * Sem ffprobe: se o vídeo não tiver áudio, o próprio ffmpeg avisa e a figurinha é cancelada.
 */
export async function createSoundStickerFromVideo(videoBuffer, { packname, author }, seconds) {
  await fs.mkdir(TEMP_DIR, { recursive: true });
  const stamp = `${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
  const input = path.join(TEMP_DIR, `sf_in_${stamp}.mp4`);
  const webpOut = path.join(TEMP_DIR, `sf_out_${stamp}.webp`);
  const audioOut = path.join(TEMP_DIR, `sf_out_${stamp}.ogg`);
  const duration = Math.min(Math.max(Number(seconds) || SOUND_STICKER_MAX_SECONDS, 1), SOUND_STICKER_MAX_SECONDS);

  const abort = new AbortController();
  try {
    await fs.writeFile(input, videoBuffer);

    const audioTask = encodeAudio({ input, out: audioOut, duration, signal: abort.signal }).catch((e) => {
      abort.abort(); // sem áudio (ou falha): para a figurinha também
      throw e;
    });
    const stickerTask = encodeSticker({ input, out: webpOut, duration, signal: abort.signal });

    const results = await Promise.allSettled([audioTask, stickerTask]);
    const failed = results.find((r) => r.status === "rejected");
    if (failed) {
      // prefere o erro do áudio (mais informativo) ao "cancelado"
      const audioErr = results[0].status === "rejected" ? results[0].reason : null;
      throw audioErr || failed.reason;
    }

    const [stickerBuffer, audioBuffer] = [results[1].value, await fs.readFile(audioOut)];
    if (!audioBuffer.length) throw new Error("o áudio convertido saiu vazio");
    return { stickerBuffer: addExif(stickerBuffer, { packname, author }), audioBuffer, seconds: duration };
  } finally {
    await Promise.allSettled([fs.rm(input, { force: true }), fs.rm(webpOut, { force: true }), fs.rm(audioOut, { force: true })]);
  }
}
