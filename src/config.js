import path from "node:path";

export const PREFIX = process.env.BOT_PREFIX || "/";
export const BOT_NAME = process.env.BOT_NAME || "5 real no Pix";
export const BOT_EMOJI = "🤖";
// Número do dono (só dígitos, com DDI). Opcional.
export const OWNER_NUMBER = process.env.OWNER_NUMBER || "";
// Número do bot para o código de pareamento. Se vazio, o bot pergunta no terminal.
export const PHONE_NUMBER = process.env.PHONE_NUMBER || "";

export const AUTH_DIR = path.resolve("assets", "auth");
export const TEMP_DIR = path.resolve("assets", "temp");
export const LOG_DIR = path.resolve("logs");

// debug | info | warn | error  (ex.: LOG_LEVEL=debug npm start)
export const LOG_LEVEL = process.env.LOG_LEVEL || "info";

// Figurinha com áudio
export const SOUND_STICKER_MAX_SECONDS = 10;
export const SOUND_STICKER_MAX_BYTES = 950_000;
export const SOUND_STICKER_MAX_PARALLEL = 2; // conversões ffmpeg simultâneas (poupa o celular)
// auto = tenta o formato nativo do WhatsApp e cai no fallback se a lib não suportar
// native = só nativo | fallback = figurinha + áudio separados
export const SOUND_STICKER_MODE = process.env.SOUND_STICKER_MODE || "auto";
