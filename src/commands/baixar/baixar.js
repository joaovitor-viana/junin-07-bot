import { bundle } from "../../lib/ctx.js";
import { download, toTarget, ytSearch } from "../../lib/dl.js";
import { toMp3 } from "../../lib/fx.js";
import { bget, uploadCatbox, jget } from "../../lib/net.js";
import { firstImage } from "../../lib/people.js";
import { bingImages, lyricsSearch } from "../../lib/web.js";
import { createHmac } from "node:crypto";

const guard = (fn) => async (c) => {
  try { await fn(c); } catch (e) {
    const m = String(e.message);
    if (/Sign in|not a bot|cookies/i.test(m)) return c.say("❌ O YouTube pediu login (anti-bot). Exporte seus cookies para um arquivo e use YT_COOKIES=/caminho/cookies.txt ao ligar o bot.");
    if (/não está instalado/.test(m)) return c.say(`❌ ${m}`);
    await c.say(`❌ Não consegui baixar: ${m.slice(0, 170)}`);
  }
};
const min = (s) => (s ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "?");
const target = async (c) => { const t = await toTarget(c.text); if (!t) throw new Error("nada encontrado"); return t; };
const sendAudio = (asDoc) => guard(async (c) => {
  c.react("🎧");
  const r = await download(await target(c), "audio");
  await c.say(`🎵 *${r.title}*\n👤 ${r.author} • ⏱ ${min(r.duration)}`);
  await c.send(asDoc ? { document: r.buffer, mimetype: "audio/mpeg", fileName: `${r.title}.mp3` } : { audio: r.buffer, mimetype: "audio/mpeg" });
});
const sendVideo = guard(async (c) => {
  c.react("🎬");
  const r = await download(await target(c), "video");
  await c.send({ video: r.buffer, mimetype: "video/mp4", caption: `🎬 *${r.title}*` });
});
const urlVideo = guard(async (c) => { c.react("📥"); const r = await download(c.args[0], "video"); await c.send({ video: r.buffer, mimetype: "video/mp4", caption: `📥 ${r.title || ""}` }); });
const urlAudio = guard(async (c) => { c.react("📥"); const r = await download(c.args[0], "audio"); await c.send({ audio: r.buffer, mimetype: "audio/mpeg" }); });
const U = (fn) => ({ needsArg: "url", run: fn });

async function acr(buffer) {
  const { ACRCLOUD_HOST: host, ACRCLOUD_KEY: key, ACRCLOUD_SECRET: secret } = process.env;
  if (!host || !key || !secret) throw new Error("configure ACRCLOUD_HOST, ACRCLOUD_KEY e ACRCLOUD_SECRET (grátis em acrcloud.com)");
  const ts = Math.floor(Date.now() / 1000), sig = createHmac("sha1", secret).update(`POST\n/v1/identify\n${key}\naudio\n1\n${ts}`).digest("base64");
  const f = new FormData();
  f.append("sample", new Blob([buffer]), "a.mp3"); f.append("sample_bytes", String(buffer.length)); f.append("access_key", key);
  f.append("data_type", "audio"); f.append("signature_version", "1"); f.append("signature", sig); f.append("timestamp", String(ts));
  return (await fetch(`https://${host}/v1/identify`, { method: "POST", body: f, signal: AbortSignal.timeout(30000) })).json();
}

export default bundle("baixar", {
  play: { needsArg: '"nome ou url"', run: sendAudio(false) }, play_audio: { needsArg: '"nome ou url"', run: sendAudio(false) },
  playdoc: { needsArg: '"nome ou url"', run: sendAudio(true) },
  playvideo: { needsArg: '"nome ou url"', run: sendVideo }, play_video: { needsArg: '"nome ou url"', run: sendVideo },
  ytbuscar: { needsArg: '"busca"', run: guard(async (c) => {
    const r = await ytSearch(c.text, 6);
    await c.say(`*🔎 YOUTUBE — ${c.text}*\n\n${r.map((x, i) => `${i + 1}. *${x.title}*\n   ${x.channel} • ${min(x.duration)}\n   ${x.url}`).join("\n\n")}`);
  }) },
  ytmp3: U(urlAudio), ytmp4: U(urlVideo),
  tiktok: U(urlVideo), tiktok2: U(urlAudio),
  instagram: U(urlVideo), insta2: U(urlVideo), insta_video: U(urlVideo), insta_audio: U(urlAudio),
  facebook_video: U(urlVideo), facebook_audio: U(urlAudio), pinterest_video: U(urlVideo),
  pinterest: { needsArg: '"tema"', run: guard(async (c) => {
    if (/^https?:\/\//.test(c.text)) return urlVideo(c);
    const img = await firstImage(await bingImages(`${c.text} pinterest`, 6));
    if (!img) return c.say("❌ Nada encontrado.");
    await c.send({ image: img.buffer, caption: `📌 ${c.text}` });
  }) },
  lyrics: { needsArg: '"música"', run: guard(async (c) => { const l = await lyricsSearch(c.text); if (!l) return c.say("❌ Letra não encontrada."); await c.say(`*🎵 ${l.title}* — ${l.artist}\n\n${l.text.slice(0, 3500)}`); }) },
  deezer: { needsArg: '"música"', run: guard(async (c) => {
    const r = (await jget(`https://api.deezer.com/search?q=${encodeURIComponent(c.text)}&limit=1`)).data?.[0];
    if (!r) return c.say("❌ Música não encontrada.");
    await c.say(`🎶 *${r.title}* — ${r.artist.name}\n💿 ${r.album.title} • ⏱ ${min(r.duration)}\n(prévia de 30s)`);
    await c.send({ audio: await bget(r.preview), mimetype: "audio/mpeg" });
  }) },
  shazam: guard(async (c) => {
    const m = c.media(["audio", "video"]); if (!m) return c.say("Marque um *áudio* ou *vídeo*.");
    c.react("🎧");
    const j = await acr((await toMp3(await c.download(m))).subarray(0, 600_000));
    const s = j.metadata?.music?.[0];
    if (!s) return c.say("❌ Não consegui identificar a música.");
    await c.say(`🎧 *${s.title}*\n👤 ${s.artists?.map((a) => a.name).join(", ")}\n💿 ${s.album?.name || "?"}`);
  }),
  gitclone: { needsArg: "url", run: guard(async (c) => {
    const m = c.args[0].match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i); if (!m) return c.say("Use um link do GitHub: github.com/usuario/repo");
    const repo = m[2].replace(/\.git$/, "");
    c.react("📦");
    await c.send({ document: await bget(`https://codeload.github.com/${m[1]}/${repo}/zip/HEAD`, { timeout: 120000 }), mimetype: "application/zip", fileName: `${repo}.zip` });
  }) },
  imgpralink: guard(async (c) => { const m = c.media(["image"]); if (!m) return c.say("Marque uma *imagem*."); await c.say(`🔗 ${await uploadCatbox(await c.download(m), "img.jpg")}`); }),
  videopralink: guard(async (c) => { const m = c.media(["video"]); if (!m) return c.say("Marque um *vídeo*."); await c.say(`🔗 ${await uploadCatbox(await c.download(m), "video.mp4")}`); }),
});
