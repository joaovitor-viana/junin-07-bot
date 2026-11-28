import { bundle } from "../../lib/ctx.js";
import { MODES, getMode, sendButtons } from "../../lib/buttons.js";
import { findFont, ffGen } from "../../lib/ff.js";
import { ytdlp, run } from "../../lib/dl.js";
import { geminiKey } from "../../lib/web.js";
import { G, saveG } from "../../lib/state.js";

const O = (def) => ({ owner: true, ...def });
const ENDPOINTS = [
  ["Open-Meteo", "https://geocoding-api.open-meteo.com/v1/search?name=sp&count=1", "clima"],
  ["waifu.pics", "https://api.waifu.pics/sfw/waifu", "reações, waifu, figanime"],
  ["Jikan", "https://api.jikan.moe/v4/anime?q=naruto&limit=1", "animeinfo, personagens"],
  ["Wikipédia", "https://pt.wikipedia.org/api/rest_v1/page/summary/Brasil", "wikipedia"],
  ["Wiktionary", "https://pt.wiktionary.org/api/rest_v1/page/definition/casa", "dicionario"],
  ["LRCLIB", "https://lrclib.net/api/search?q=hello", "letra, lyrics"],
  ["Bing imagens", "https://www.bing.com/images/search?q=gato&adlt=strict", "piterest, bingimg, pinterest"],
  ["DuckDuckGo", "https://html.duckduckgo.com/html/?q=teste", "buscar"],
  ["Google Notícias", "https://news.google.com/rss?hl=pt-BR&gl=BR&ceid=BR:pt-419", "noticias, terra, noticiaesp"],
  ["AwesomeAPI", "https://economia.awesomeapi.com.br/json/last/USD-BRL", "moedas"],
  ["Pollinations", "https://image.pollinations.ai/prompt/gato?width=64&height=64", "criarimg"],
  ["thum.io", "https://image.thum.io/get/width/200/https://example.com", "printsite"],
  ["Google Tradutor", "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=oi", "traduzir"],
  ["Google TTS", "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=pt&q=oi", "falar"],
  ["Deezer", "https://api.deezer.com/search?q=a&limit=1", "deezer"],
  ["TVMaze", "https://api.tvmaze.com/singlesearch/shows?q=lost", "serie"],
  ["iTunes", "https://itunes.apple.com/search?term=matrix&media=movie&country=BR&limit=1", "filme"],
  ["Google Books", "https://www.googleapis.com/books/v1/volumes?q=dom&maxResults=1", "book"],
  ["ViaCEP / BrasilAPI", "https://viacep.com.br/ws/01001000/json/", "cep, ddd (VIP)"],
  ["meme-api", "https://meme-api.com/gimme", "figmeme"],
  ["catbox", "https://catbox.moe/", "imgpralink, videopralink"],
  ["GitHub", "https://codeload.github.com/octocat/Hello-World/zip/HEAD", "gitclone"],
];
const check = async ([name, url, cmds]) => {
  try { const r = await fetch(url, { signal: AbortSignal.timeout(12000), headers: { "user-agent": "Mozilla/5.0" } }); return [r.ok || r.status === 302, name, cmds, `HTTP ${r.status}`]; }
  catch (e) { return [false, name, cmds, String(e.cause?.code || e.message).slice(0, 30)]; }
};
const tool = async (name, fn, cmds) => { try { return [true, name, cmds, String(await fn()).split("\n")[0].slice(0, 40)]; } catch (e) { return [false, name, cmds, String(e.message).slice(0, 50)]; } };

export default bundle("botoes", {
  botoes: O({ run: async (c) => {
    const a = (c.args[0] || "").toLowerCase();
    if (a === "header") { G.buttonHeader = c.args[1] !== "0"; saveG(); return c.say(`🖼️ Imagem no topo do menu: *${G.buttonHeader ? "ligada" : "desligada"}*`); }
    if (!MODES.includes(a)) return c.say(`*🔘 BOTÕES*\n\nModo atual: *${getMode()}*\n\nEscolha com *${c.prefix}botoes <modo>*:\n• *native* — padrão (lista + botões)\n• *hl* — formato alternativo da biblioteca\n• *legacy* — botões antigos\n• *off* — só texto\n\nNão sabe qual? Use *${c.prefix}testbotoes* e veja qual aparece. Imagem do topo: *${c.prefix}botoes header 0/1*`);
    G.buttonMode = a; saveG(); await c.say(`✅ Modo de botões: *${a}*. Teste com *${c.prefix}menu*.`);
  } }),
  testbotoes: O({ run: async (c) => {
    await c.say("🧪 Vou enviar o mesmo menu de teste em cada modo. Veja qual mostra *botões clicáveis* e ative com */botoes <modo>*.");
    for (const mode of ["native", "hl", "legacy"]) {
      const ok = await sendButtons(c, {
        text: `🧪 *Teste — modo ${mode}*\nToque em um botão.`, footer: "teste de botões", mentions: [],
        list: { title: "📂 Abrir lista", sections: [{ title: "Exemplo", rows: [{ title: `${c.prefix}ping`, description: "testa o bot", id: `${c.prefix}ping` }, { title: `${c.prefix}infobot`, id: `${c.prefix}infobot` }] }] },
        quick: [{ text: "🏓 Ping", id: `${c.prefix}ping` }, { text: "📜 Menu", id: `${c.prefix}menu` }],
      }, mode);
      if (!ok) await c.say(`❌ O modo *${mode}* deu erro ao enviar.`);
      await new Promise((r) => setTimeout(r, 1200));
    }
    await c.say(`Depois: *${c.prefix}botoes native* (ou hl / legacy / off).`);
  } }),
  diagnostico: O({ run: async (c) => {
    await c.say("🔎 Verificando ferramentas e serviços (uns 15s)...");
    const local = await Promise.all([
      tool("ffmpeg", async () => (await run("ffmpeg", ["-version"], { timeout: 10000 })).split("\n")[0], "figurinhas, áudio, vídeo, logos"),
      tool("fonte (logos/ttp)", async () => findFont(), "logos, ttp, attp, qc"),
      tool("yt-dlp", async () => (await ytdlp(["--version"], { timeout: 15000 })).trim(), "play, ytmp3/4, tiktok, instagram, facebook"),
      tool("imagemagick", async () => (await run("convert", ["-version"], { timeout: 10000 }).catch(() => run("magick", ["-version"], { timeout: 10000 }))), "togif (sticker animado)"),
      tool("chave Gemini", async () => { if (!geminiKey()) throw new Error("não configurada (/setgemini)"); return "ok"; }, "gemini, gpt, simi, totext"),
      tool("ACRCloud", async () => { if (!process.env.ACRCLOUD_KEY) throw new Error("não configurado"); return "ok"; }, "shazam"),
      tool("Tenor", async () => { if (!process.env.TENOR_API_KEY) throw new Error("não configurado"); return "ok"; }, "emoji"),
      tool("drawtext", async () => { await ffGen(["-f", "lavfi", "-i", "color=c=black:s=64x64:d=1", "-vf", `drawtext=fontfile='${findFont().replace(/:/g, "\\:")}':text=a`, "-frames:v", "1"], "png"); return "ok"; }, "logos, ttp, attp"),
    ]);
    const net = await Promise.all(ENDPOINTS.map(check));
    const all = [...local, ...net], bad = all.filter((x) => !x[0]);
    const line = ([ok, n, cmds, d]) => `${ok ? "✅" : "❌"} ${n}${ok ? "" : ` — ${d}\n     ↳ afeta: ${cmds}`}`;
    await c.say(`*🩺 DIAGNÓSTICO*\n\n*Ferramentas*\n${local.map(line).join("\n")}\n\n*Internet / serviços*\n${net.map(line).join("\n")}\n\n${bad.length ? `⚠️ ${bad.length} item(ns) com problema. Instale/configure o que está ❌ (veja *${c.prefix}configurarbot*).` : "🎉 Tudo certo!"}`);
  } }),
});
