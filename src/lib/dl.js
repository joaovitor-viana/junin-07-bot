// Downloads via yt-dlp (YouTube, TikTok, Instagram, Facebook, Pinterest...). Instalação: pkg install yt-dlp  |  pip install -U yt-dlp
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { TEMP_DIR } from "../config.js";

export function run(bin, args, { timeout = 180_000 } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"] });
    let out = "", err = "";
    const t = setTimeout(() => { p.kill("SIGKILL"); reject(new Error("tempo esgotado")); }, timeout);
    p.stdout.on("data", (d) => (out += d)); p.stderr.on("data", (d) => (err = (err + d).slice(-4000)));
    p.on("error", (e) => { clearTimeout(t); reject(e.code === "ENOENT" ? new Error(`${bin} não está instalado (Termux: pkg install ${bin})`) : e); });
    p.on("close", (code) => { clearTimeout(t); code === 0 ? resolve(out) : reject(new Error(err.trim().split("\n").filter(Boolean).slice(-1)[0] || `${bin} saiu com código ${code}`)); });
  });
}

let jsFlags = ["--js-runtimes", "node", "--remote-components", "ejs:github"]; // YouTube atual exige runtime JS
const cookieArgs = () => (process.env.YT_COOKIES ? ["--cookies", process.env.YT_COOKIES] : []);
export async function ytdlp(args, opts) {
  try { return await run("yt-dlp", [...jsFlags, ...cookieArgs(), ...args], opts); }
  catch (e) {
    if (jsFlags.length && /no such option|js-runtimes|remote-components|unrecognized/i.test(e.message)) { jsFlags = []; return run("yt-dlp", [...cookieArgs(), ...args], opts); }
    throw e;
  }
}

export async function ytSearch(q, n = 5) {
  const out = await ytdlp([`ytsearch${n}:${q}`, "--flat-playlist", "--dump-json", "--no-warnings", "-q"], { timeout: 60_000 });
  return out.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).map((j) => ({
    id: j.id, title: j.title, channel: j.channel || j.uploader, duration: j.duration, url: j.url?.startsWith("http") ? j.url : `https://www.youtube.com/watch?v=${j.id}`,
  }));
}
const isUrl = (s) => /^https?:\/\//i.test(s);
export const toTarget = async (q) => (isUrl(q) ? q : (await ytSearch(q, 1))[0]?.url);

/** kind: audio | video. Devolve { buffer, title, author, duration, ext }. */
export async function download(target, kind = "audio", { maxMb = 80, maxSec = 3600 } = {}) {
  await fs.mkdir(TEMP_DIR, { recursive: true });
  const base = crypto.randomBytes(6).toString("hex");
  const tpl = path.join(TEMP_DIR, `${base}.%(ext)s`);
  const fmt = kind === "audio"
    ? ["-f", "bestaudio/best", "-x", "--audio-format", "mp3", "--audio-quality", "5"]
    : ["-f", "b[height<=720][ext=mp4]/b[ext=mp4]/b[height<=720]/b", "--merge-output-format", "mp4"];
  const args = [target, "--no-playlist", "-q", "--no-warnings", "--max-filesize", `${maxMb}M`, "--match-filter", `duration<${maxSec}`,
    ...fmt, "-o", tpl, "--no-simulate", "--print", "%(title)s\t%(uploader)s\t%(duration)s"];
  try {
    const out = await ytdlp(args);
    const [title = "", author = "", duration = ""] = out.trim().split("\n").pop().split("\t");
    const files = (await fs.readdir(TEMP_DIR)).filter((f) => f.startsWith(base + "."));
    if (!files.length) throw new Error("não consegui baixar (mídia muito longa/grande ou indisponível)");
    const file = path.join(TEMP_DIR, files[0]);
    return { buffer: await fs.readFile(file), title, author, duration: Number(duration) || 0, ext: path.extname(file).slice(1) };
  } finally {
    for (const f of await fs.readdir(TEMP_DIR).catch(() => [])) if (f.startsWith(base + ".")) fs.rm(path.join(TEMP_DIR, f), { force: true });
  }
}

export async function autoDownload(c, url) {
  const r = await download(url, "video");
  await c.sock.sendMessage(c.from, { video: r.buffer, caption: `📥 ${r.title || "Download automático"}`, mimetype: "video/mp4" }, { quoted: c.info });
}
