import { bundle } from "../../lib/ctx.js";
import { ytdlp } from "../../lib/dl.js";
import { jget } from "../../lib/net.js";
import { firstImage } from "../../lib/people.js";
import { bingImages, ddgSearch, gemini, jikan, lyricsSearch, news, weather, WMO, wiki } from "../../lib/web.js";
import { fmtNum } from "../../lib/text.js";

const enc = encodeURIComponent;
const NO_KEY = (c) => c.say(`🔑 A IA não está configurada.\nO dono precisa usar *${c.prefix}setgemini SUA_CHAVE* (grátis em aistudio.google.com/apikey) ou definir GEMINI_API_KEY.`);
const SYS = "Você é um assistente de WhatsApp. Responda em português do Brasil, de forma clara e curta (máx. ~1200 caracteres).";
const html = (s) => String(s).replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
const guard = (fn) => async (c) => {
  try { await fn(c); } catch (e) {
    if (e.message === "NO_KEY") return NO_KEY(c);
    await c.say(`❌ Não consegui: ${String(e.message).slice(0, 160)}`);
  }
};
const ai = guard(async (c) => { c.react("🤖"); await c.say(await gemini(c.text, { system: SYS })); });
const imgSearch = (suffix = "") => guard(async (c) => {
  c.react("🔎");
  const urls = await bingImages(`${c.text} ${suffix}`.trim(), 6);
  const img = await firstImage(urls);
  if (!img) return c.say("❌ Não encontrei imagens para isso.");
  await c.send({ image: img.buffer, caption: `🔎 *${c.text}*` });
});

export default bundle("pesquisas", {
  gemini: { needsArg: '"pergunta"', run: ai }, gpt: { needsArg: '"pergunta"', run: ai },
  ytstalk: { needsArg: "@canal", run: guard(async (c) => {
    const h = c.args[0].replace(/^@?/, "@");
    const j = JSON.parse(await ytdlp([`https://www.youtube.com/${h}`, "-J", "--flat-playlist", "--playlist-end", "1", "-q", "--no-warnings"], { timeout: 60000 }));
    await c.say(`*📺 ${j.channel || j.title}*\n\n• Inscritos: ${j.channel_follower_count ? fmtNum(j.channel_follower_count) : "?"}\n• Link: ${j.channel_url || j.webpage_url}\n\n${(j.description || "").slice(0, 400)}`);
  }) },
  animeinfo: { needsArg: '"nome"', run: guard(async (c) => {
    const a = await jikan("anime", c.text);
    if (!a) return c.say("❌ Anime não encontrado.");
    const cap = `*🎌 ${a.title}*${a.title_english ? ` _(${a.title_english})_` : ""}\n\n⭐ Nota: ${a.score ?? "?"} • 📺 ${a.type || "?"} • Eps: ${a.episodes ?? "?"}\n📅 ${a.aired?.string || "?"} • Status: ${a.status}\n🎭 ${(a.genres || []).map((g) => g.name).join(", ")}\n\n${(a.synopsis || "").slice(0, 600)}...`;
    const img = a.images?.jpg?.large_image_url;
    await (img ? c.send({ image: { url: img }, caption: cap }) : c.say(cap));
  }) },
  piterest: { needsArg: '"tema"', run: imgSearch("pinterest") },
  bingimg: { needsArg: '"tema"', run: imgSearch() },
  letra: { needsArg: '"música"', run: guard(async (c) => {
    const l = await lyricsSearch(c.text);
    if (!l) return c.say("❌ Letra não encontrada.");
    await c.say(`*🎵 ${l.title}* — ${l.artist}\n\n${l.text.slice(0, 3500)}`);
  }) },
  dicionario: { needsArg: '"palavra"', run: guard(async (c) => {
    const w = c.args[0].toLowerCase();
    const r = await jget(`https://pt.wiktionary.org/api/rest_v1/page/definition/${enc(w)}`).catch(() => null);
    const list = r?.pt || r?.[Object.keys(r || {})[0]];
    if (!list?.length) return c.say(`❌ Não achei *${w}* no dicionário.`);
    const out = list.slice(0, 3).map((e) => `*${e.partOfSpeech}*\n${e.definitions.slice(0, 3).map((d, i) => `${i + 1}. ${html(d.definition)}`).join("\n")}`).join("\n\n");
    await c.say(`📖 *${w}*\n\n${out}`.slice(0, 3500));
  }) },
  criarimg: { needsArg: '"descrição"', run: guard(async (c) => {
    c.react("🎨");
    const { bget } = await import("../../lib/net.js");
    const b = await bget(`https://image.pollinations.ai/prompt/${enc(c.text)}?width=1024&height=1024&nologo=true&safe=true`, { timeout: 90000 });
    await c.send({ image: b, caption: `🎨 ${c.text}` });
  }) },
  npm: { needsArg: "pacote", run: guard(async (c) => {
    const r = await jget(`https://registry.npmjs.org/${enc(c.args[0])}`);
    const l = r["dist-tags"]?.latest, v = r.versions?.[l] || {};
    await c.say(`*📦 ${r.name}* v${l}\n\n${r.description || ""}\n\n• Licença: ${v.license || "?"}\n• Autor: ${v.author?.name || r.maintainers?.[0]?.name || "?"}\n• Instalar: \`npm i ${r.name}\`\n• https://www.npmjs.com/package/${r.name}`);
  }) },
  noticias: guard(async (c) => { const n = await news("", 8); await c.say(`*📰 NOTÍCIAS*\n\n${n.map((x, i) => `${i + 1}. ${x.title}\n${x.url}`).join("\n\n")}`); }),
  terra: guard(async (c) => { const n = await news("site:terra.com.br", 8); await c.say(`*📰 TERRA*\n\n${n.map((x, i) => `${i + 1}. ${x.title}\n${x.url}`).join("\n\n")}`); }),
  noticiaesp: { needsArg: '"assunto"', run: guard(async (c) => {
    const n = await news(c.text, 6);
    if (!n.length) return c.say("❌ Nada encontrado.");
    await c.say(`*📰 ${c.text.toUpperCase()}*\n\n${n.map((x, i) => `${i + 1}. ${x.title}\n${x.url}`).join("\n\n")}`);
  }) },
  buscar: { needsArg: '"pesquisa"', run: guard(async (c) => {
    const r = await ddgSearch(c.text, 5);
    if (!r.length) return c.say("❌ Nada encontrado.");
    await c.say(`*🔍 ${c.text}*\n\n${r.map((x, i) => `${i + 1}. *${x.title}*\n${x.snippet.slice(0, 160)}\n${x.url}`).join("\n\n")}`);
  }) },
  wikipedia: { needsArg: '"assunto"', run: guard(async (c) => {
    const w = await wiki(c.text);
    if (!w) return c.say("❌ Nada encontrado na Wikipédia.");
    const cap = `*📚 ${w.title}*\n\n${w.text.slice(0, 1200)}\n\n${w.url}`;
    await (w.img ? c.send({ image: { url: w.img }, caption: cap }) : c.say(cap));
  }) },
  book: { needsArg: '"livro"', run: guard(async (c) => {
    const r = await jget(`https://www.googleapis.com/books/v1/volumes?q=${enc(c.text)}&maxResults=1`);
    const v = r.items?.[0]?.volumeInfo;
    if (!v) return c.say("❌ Livro não encontrado.");
    const cap = `*📖 ${v.title}*\n\n• Autor: ${(v.authors || ["?"]).join(", ")}\n• Ano: ${v.publishedDate || "?"} • Págs: ${v.pageCount || "?"}\n• Nota: ${v.averageRating || "?"}\n\n${(v.description || "").slice(0, 700)}\n\n${v.infoLink || ""}`;
    const img = v.imageLinks?.thumbnail?.replace("http:", "https:");
    await (img ? c.send({ image: { url: img }, caption: cap }) : c.say(cap));
  }) },
  clima: { needsArg: '"cidade"', run: guard(async (c) => {
    const w = await weather(c.text);
    if (!w) return c.say("❌ Cidade não encontrada.");
    const n = w.current, d = w.daily;
    await c.say(`*🌦 CLIMA — ${w.place}*\n\n🌡 Agora: *${n.temperature_2m}°C* (sensação ${n.apparent_temperature}°C)\n☁️ ${WMO[n.weather_code] || "—"}\n💧 Umidade: ${n.relative_humidity_2m}% • 💨 Vento: ${n.wind_speed_10m} km/h\n\n*Próximos dias*\n${d.time.map((t, i) => `• ${t.slice(8)}/${t.slice(5, 7)}: ${d.temperature_2m_min[i]}°–${d.temperature_2m_max[i]}°C • chuva ${d.precipitation_probability_max[i] ?? "?"}%`).join("\n")}`);
  }) },
  filme: { needsArg: '"filme"', run: guard(async (c) => {
    const r = await jget(`https://itunes.apple.com/search?term=${enc(c.text)}&media=movie&country=BR&limit=1`);
    const m = r.results?.[0];
    if (!m) return c.say("❌ Filme não encontrado.");
    const cap = `*🎬 ${m.trackName}*\n\n• Gênero: ${m.primaryGenreName} • Ano: ${(m.releaseDate || "").slice(0, 4)}\n• Direção: ${m.artistName}\n• Classificação: ${m.contentAdvisoryRating || "?"}\n\n${(m.longDescription || "").slice(0, 700)}`;
    await c.send({ image: { url: (m.artworkUrl100 || "").replace("100x100", "600x600") }, caption: cap }).catch(() => c.say(cap));
  }) },
  serie: { needsArg: '"série"', run: guard(async (c) => {
    const s = await jget(`https://api.tvmaze.com/singlesearch/shows?q=${enc(c.text)}`);
    const cap = `*📺 ${s.name}*\n\n• Gênero: ${(s.genres || []).join(", ") || "?"} • Status: ${s.status}\n• Estreia: ${s.premiered || "?"} • Nota: ${s.rating?.average ?? "?"}\n• Canal: ${s.network?.name || s.webChannel?.name || "?"}\n\n${html(s.summary || "").slice(0, 700)}`;
    await (s.image?.original ? c.send({ image: { url: s.image.original }, caption: cap }) : c.say(cap));
  }) },
});
