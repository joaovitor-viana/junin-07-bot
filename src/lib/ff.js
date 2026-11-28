import crypto from "node:crypto";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { TEMP_DIR } from "../config.js";
import { runFfmpeg } from "../utils/ffmpeg.js";

const tmp = (ext) => path.join(TEMP_DIR, `${crypto.randomBytes(6).toString("hex")}.${ext}`);

/** Roda ffmpeg com um buffer de entrada e devolve o buffer de saída. */
export async function ffBuf(input, inExt, args, outExt, { pre = [] } = {}) {
  await fs.mkdir(TEMP_DIR, { recursive: true });
  const i = tmp(inExt), o = tmp(outExt);
  await fs.writeFile(i, input);
  try {
    await runFfmpeg([...pre, "-i", i, ...args, o]);
    return await fs.readFile(o);
  } finally {
    fs.rm(i, { force: true }); fs.rm(o, { force: true });
  }
}
/** ffmpeg sem entrada (lavfi), saída em buffer. */
export async function ffGen(args, outExt) {
  await fs.mkdir(TEMP_DIR, { recursive: true });
  const o = tmp(outExt);
  try {
    await runFfmpeg([...args, o]);
    return await fs.readFile(o);
  } finally { fs.rm(o, { force: true }); }
}
export async function withTextFile(text, fn) {
  await fs.mkdir(TEMP_DIR, { recursive: true });
  const f = tmp("txt");
  await fs.writeFile(f, text);
  try { return await fn(f); } finally { fs.rm(f, { force: true }); }
}
export const esc = (p) => p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");

let fontCache;
export function findFont(bold = true) {
  if (fontCache) return fontCache;
  const cands = [
    process.env.FONT_PATH,
    "/system/fonts/Roboto-Black.ttf", "/system/fonts/Roboto-Bold.ttf", "/system/fonts/Roboto-Regular.ttf", "/system/fonts/DroidSans-Bold.ttf", "/system/fonts/DroidSans.ttf",
    "/data/data/com.termux/files/usr/share/fonts/TTF/DejaVuSans-Bold.ttf", "/data/data/com.termux/files/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf", "/usr/share/fonts/noto/NotoSans-Bold.ttf",
  ].filter(Boolean);
  fontCache = cands.find((f) => fsSync.existsSync(f));
  if (!fontCache) {
    try { fontCache = spawnSync("fc-match", ["-f", "%{file}", "sans:bold"]).stdout.toString().trim() || null; } catch {}
  }
  if (!fontCache) throw new Error("nenhuma fonte encontrada. Defina FONT_PATH=/caminho/fonte.ttf");
  return fontCache;
}
export function wrap(text, width) {
  const out = [];
  for (const para of String(text).split("\n")) {
    let line = "";
    for (const w of para.split(/\s+/)) {
      if (!w) continue;
      if ((line + " " + w).trim().length > width) { if (line) out.push(line); line = w; } else line = (line + " " + w).trim();
    }
    out.push(line);
  }
  return out.join("\n");
}
