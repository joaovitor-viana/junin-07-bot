import crypto from "node:crypto";
import { bundle } from "../../lib/ctx.js";
import { ffBuf } from "../../lib/ff.js";
import { quoteCard, textSticker } from "../../lib/fx.js";
import { botName } from "../../lib/menus.js";
import { bget, jget } from "../../lib/net.js";
import { run } from "../../lib/dl.js";
import { G, saveG, saveGR, saveU } from "../../lib/state.js";
import { webpExif, toSticker } from "../../lib/webp.js";
import { TEMP_DIR } from "../../config.js";
import fs from "node:fs/promises";
import path from "node:path";

const wrap = (fn) => async (c) => {
  try { await fn(c); } catch (e) { await c.say(`❌ Falha: ${String(e.message).slice(0, 170)}`); }
};
const packOf = (c) => ({ pack: c.user.take?.pack || botName(), author: c.user.take?.author ?? c.pushname });
const sha = (m) => (m?.fileSha256 ? Buffer.from(m.fileSha256).toString("base64") : "");

function makeS(mode) {
  return wrap(async (c) => {
    const m = c.media(["image", "video", "sticker"]);
    if (!m) return c.say(`Envie ou marque uma *imagem/vídeo/gif* com *${c.prefix}${c.command}*.`);
    c.react("⏳");
    const buf = await c.download(m);
    if (m.kind === "sticker") return c.send({ sticker: webpExif(buf, { ...packOf(c), emojis: ["🤖"] }) });
    if (m.kind === "video" && (m.msg.seconds || 0) > 10) return c.say("❌ Para figurinha animada o vídeo deve ter até *10 segundos*.");
    await c.send({ sticker: await toSticker(buf, { kind: m.kind, mode, ...packOf(c) }) });
  });
}
async function webpToPng(buf) {
  try { return await ffBuf(buf, "webp", ["-frames:v", "1"], "png"); } catch {}
  await fs.mkdir(TEMP_DIR, { recursive: true });
  const i = path.join(TEMP_DIR, `${crypto.randomBytes(5).toString("hex")}.webp`), o = i.replace(".webp", ".png");
  await fs.writeFile(i, buf);
  try {
    await run("convert", [`${i}[0]`, o], { timeout: 30000 }).catch(() => run("magick", [`${i}[0]`, o], { timeout: 30000 }));
    return await fs.readFile(o);
  } finally { fs.rm(i, { force: true }); fs.rm(o, { force: true }); }
}
async function webpToMp4(buf) {
  await fs.mkdir(TEMP_DIR, { recursive: true });
  const id = crypto.randomBytes(5).toString("hex"), i = path.join(TEMP_DIR, `${id}.webp`), g = path.join(TEMP_DIR, `${id}.gif`);
  await fs.writeFile(i, buf);
  try {
    await run("convert", [i, g], { timeout: 60000 }).catch(() => run("magick", [i, g], { timeout: 60000 }));
    return await ffBuf(await fs.readFile(g), "gif", ["-movflags", "faststart", "-pix_fmt", "yuv420p", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2"], "mp4");
  } finally { fs.rm(i, { force: true }); fs.rm(g, { force: true }); }
}

const TTP_STYLES = [["white", "black"], ["yellow", "black"], ["cyan", "0x003355"], ["0xff6ec7", "black"], ["0x6bff6b", "0x003300"], ["0xff4d4d", "white"]];
const REACTIONS = ["bully", "cuddle", "cry", "hug", "awoo", "kiss", "lick", "pat", "smug", "bonk", "yeet", "blush", "smile", "wave", "highfive", "handhold", "nom", "bite", "glomp", "slap", "kill", "happy", "wink", "poke", "dance", "cringe"];

const defs = { s: makeS("full"), f: makeS("crop"), figu: makeS("circle") };
for (const [i, name] of ["ttp", "ttp2", "ttp3", "ttp4", "ttp5", "ttp6"].entries()) {
  defs[name] = { needsArg: '"texto"', run: wrap(async (c) => c.send({ sticker: await textSticker(c.text, { color: TTP_STYLES[i][0], border: TTP_STYLES[i][1], variant: 0, ...packOf(c) }) })) };
}
for (const [i, name] of ["attp", "attp2", "attp3", "attp4"].entries()) {
  defs[name] = { needsArg: '"texto"', run: wrap(async (c) => c.send({ sticker: await textSticker(c.text, { animated: true, border: i % 2 ? "white" : "black", variant: i, ...packOf(c) }) })) };
}
for (const r of REACTIONS) {
  defs[r] = wrap(async (c) => {
    const j = await jget(`https://api.waifu.pics/sfw/${r}`);
    const gif = await bget(j.url);
    await c.send({ sticker: await toSticker(gif, { kind: "video", mode: "full", ...packOf(c) }) });
  });
}
Object.assign(defs, {
  qc: { needsArg: '"texto"', run: wrap(async (c) => c.send({ sticker: await quoteCard(c.text, c.pushname, packOf(c)) })) },
  rename: wrap(async (c) => {
    const q = c.quoted?.message?.stickerMessage;
    if (!q) return c.say(`Marque uma *figurinha* e use *${c.prefix}rename pack/autor*`);
    const [pack, author = ""] = c.text.split("/").map((x) => x.trim());
    if (!pack) return c.say("Uso: *rename pack/autor*");
    await c.send({ sticker: webpExif(await c.download({ kind: "sticker", msg: q }), { pack, author }) });
  }),
  take: wrap(async (c) => {
    const q = c.quoted?.message?.stickerMessage;
    if (!q) return c.say(`Marque uma *figurinha* e use *${c.prefix}take* (opcional: pack/autor).`);
    const [p, a] = c.text ? c.text.split("/").map((x) => x.trim()) : [];
    const pk = p ? { pack: p, author: a ?? "" } : packOf(c);
    await c.send({ sticker: webpExif(await c.download({ kind: "sticker", msg: q }), pk) });
  }),
  rgtake: { needsArg: '"pack/autor"', run: async (c) => {
    const [pack, author = ""] = c.text.split("/").map((x) => x.trim());
    c.user.take = { pack, author }; saveU();
    await c.say(`✅ Suas figurinhas agora usam:\n• Pack: *${pack}*\n• Autor: *${author || "—"}*`);
  } },
  mytake: async (c) => c.say(c.user.take ? `🏷️ Seu take:\n• Pack: *${c.user.take.pack}*\n• Autor: *${c.user.take.author || "—"}*` : "Você não definiu take. Use *rgtake pack/autor*."),
  rmtake: async (c) => { c.user.take = null; saveU(); await c.say("🗑️ Take removido."); },
  idfigu: wrap(async (c) => {
    const q = c.quoted?.message?.stickerMessage;
    if (!q) return c.say("Marque uma *figurinha*.");
    await c.say(`🆔 *ID da figurinha*\n\n${sha(q)}`);
  }),
  toimg: wrap(async (c) => {
    const m = c.media(["sticker"]);
    if (!m) return c.say("Marque uma *figurinha*.");
    c.react("⏳");
    await c.send({ image: await webpToPng(await c.download(m)), caption: "🖼️ Aqui está!" });
  }),
  togif: wrap(async (c) => {
    const m = c.media(["sticker"]);
    if (!m) return c.say("Marque uma *figurinha animada*.");
    c.react("⏳");
    await c.send({ video: await webpToMp4(await c.download(m)), gifPlayback: true, mimetype: "video/mp4" });
  }),
  figemoji: { needsArg: '"🥺"', run: wrap(async (c) => {
    const cps = [...c.text.trim()].map((ch) => ch.codePointAt(0).toString(16));
    const clean = cps.includes("200d") ? cps : cps.filter((x) => x !== "fe0f");
    const png = await bget(`https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.0.3/assets/72x72/${clean.slice(0, 8).join("-")}.png`);
    await c.send({ sticker: await toSticker(png, { kind: "image", mode: "full", ...packOf(c) }) });
  }) },
  rgfigu: { admin: true, run: async (c) => {
    const q = c.quoted?.message?.stickerMessage;
    if (!q || !c.args[0]) return c.say(`Marque uma *figurinha* e use *${c.prefix}rgfigu comando* (ex.: *rgfigu menu*).`);
    c.gdata.stickerCmds ||= {}; c.gdata.stickerCmds[sha(q)] = c.args[0].replace(c.prefix, "").toLowerCase(); saveGR();
    await c.say(`✅ Agora essa figurinha executa *${c.prefix}${c.args[0]}*.`);
  } },
  rmfigu: { admin: true, run: async (c) => {
    const keys = Object.keys(c.gdata.stickerCmds || {}), k = keys[parseInt(c.args[0]) - 1];
    if (!k) return c.say(`Use *${c.prefix}listafigu* e informe a posição.`);
    delete c.gdata.stickerCmds[k]; saveGR(); await c.say("🗑️ Removida.");
  } },
  listafigu: { admin: true, run: async (c) => {
    const e = Object.entries(c.gdata.stickerCmds || {});
    await c.say(`*🎴 FIGURINHAS-COMANDO*\n\n${e.map(([, v], i) => `${i + 1}. ${c.prefix}${v}`).join("\n") || "Nenhuma."}`);
  } },
});
export default bundle("figurinhas", defs);
void G; void saveG;
