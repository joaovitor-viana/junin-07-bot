// Teste local sem WhatsApp: node scripts/selftest.js
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { TEMP_DIR } from "../src/config.js";
import { checkFfmpeg } from "../src/utils/ffmpeg.js";
import { createSoundStickerFromVideo } from "../src/utils/sticker.js";

const ff = await checkFfmpeg();
console.log("ffmpeg:", ff.ok ? "OK" : `FALTANDO ${ff.missing.join(", ")}`);
if (!ff.ok) process.exit(1);

fs.mkdirSync(TEMP_DIR, { recursive: true });
const sample = path.join(TEMP_DIR, "selftest.mp4");
const gen = spawnSync("ffmpeg", [
  "-y", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc=duration=3:size=640x360:rate=25",
  "-f", "lavfi", "-i", "sine=frequency=440:duration=3", "-shortest", "-c:v", "libx264", "-c:a", "aac", sample,
]);
if (gen.status !== 0) { console.error(gen.stderr.toString()); process.exit(1); }

const r = await createSoundStickerFromVideo(fs.readFileSync(sample), { packname: "Teste", author: "Selftest" }, 3);
console.log(`sticker: ${r.stickerBuffer.length}B | áudio: ${r.audioBuffer.length}B | ${r.seconds}s`);
console.log("metadados EXIF:", r.stickerBuffer.includes(Buffer.from("sticker-pack-name")) ? "OK" : "ausentes");
fs.rmSync(sample, { force: true });
console.log("✅ pipeline de figurinha com áudio OK");
