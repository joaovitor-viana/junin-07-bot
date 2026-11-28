import { connect } from "./connection.js";
import { loadCommands } from "./commands.js";
import { startHealthServer } from "./lib/health.js";
import { SOUND_STICKER_MODE } from "./config.js";
import { checkFfmpeg } from "./utils/ffmpeg.js";
import { createLogger } from "./utils/logger.js";
import { initNativeSoundSticker } from "./utils/soundSticker.js";

const log = createLogger("main");

process.on("unhandledRejection", (e) => log.error("unhandledRejection:", e));
process.on("uncaughtException", (e) => log.error("uncaughtException:", e));

log.info(`Node ${process.version} | modo figurinha sonora: ${SOUND_STICKER_MODE}`);

// Na nuvem (Render etc.) a porta precisa abrir logo, senão o deploy falha.
startHealthServer();

const ff = await checkFfmpeg();
if (!ff.ok) {
  log.error(`ffmpeg incompleto, faltando: ${ff.missing.join(", ")}. No Termux: pkg install ffmpeg`);
  log.error("o comando /sf não vai funcionar até isso ser corrigido.");
} else {
  log.info("ffmpeg ok (libwebp + libopus)");
}

log.info(
  initNativeSoundSticker()
    ? "figurinha com som: formato NATIVO ativo"
    : "figurinha com som: formato nativo indisponível (usará figurinha + áudio)"
);

await loadCommands();
await connect();
