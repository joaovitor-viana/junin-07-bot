// Fontes públicas sem chave de API (podem mudar/cair: os comandos tratam o erro).
import { jget, tget } from "./net.js";
import { G, saveG } from "./state.js";

const dec = (s) => String(s).replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'");
const q = encodeURIComponent;

export async function bingImages(query, n = 5, { adult = false } = {}) {
  const html = await tget(`https://www.bing.com/images/search?q=${q(query)}&form=HDRSC2&first=1&adlt=${adult ? "off" : "strict"}`);
  const urls = [...html.matchAll(/murl&quot;:&quot;(https?:[^&]+?)&quot;/g)].map((m) => dec(m[1]));
  return [...new Set(urls)].filter((u) => /\.(jpe?g|png|webp)(\?|$)/i.test(u) || true).slice(0, n * 3);
}
export async function ddgSearch(query, n = 5) {
  const html = await tget(`https://html.duckduckgo.com/html/?q=${q(query)}`);
  const out = [];
  const re = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;
  for (const m of html.matchAll(re)) {
    let href = dec(m[1]); const u = href.match(/uddg=([^&]+)/); if (u) href = decodeURIComponent(u[1]);
    out.push({ title: dec(m[2]).trim(), url: href, snippet: dec(m[3]).trim() });
    if (out.length >= n) break;
  }
  return out;
}
export async function news(query, n = 6) {
  const base = query ? `https://news.google.com/rss/search?q=${q(query)}&hl=pt-BR&gl=BR&ceid=BR:pt-419` : "https://news.google.com/rss?hl=pt-BR&gl=BR&ceid=BR:pt-419";
  const xml = await tget(base);
  return [...xml.matchAll(/<item>[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<link>([\s\S]*?)<\/link>/g)].slice(0, n).map((m) => ({ title: dec(m[1].replace(/<!\[CDATA\[|\]\]>/g, "")), url: m[2].trim() }));
}
export async function wiki(term) {
  const s = await jget(`https://pt.wikipedia.org/w/api.php?action=opensearch&search=${q(term)}&limit=1&format=json`);
  const title = s?.[1]?.[0];
  if (!title) return null;
  const r = await jget(`https://pt.wikipedia.org/api/rest_v1/page/summary/${q(title)}`);
  return { title: r.title, text: r.extract, url: r.content_urls?.desktop?.page, img: r.thumbnail?.source };
}
export async function lyricsSearch(term) {
  const r = await jget(`https://lrclib.net/api/search?q=${q(term)}`);
  const hit = r.find((x) => x.plainLyrics);
  return hit ? { title: hit.trackName, artist: hit.artistName, text: hit.plainLyrics } : null;
}
export async function weather(city) {
  const g = await jget(`https://geocoding-api.open-meteo.com/v1/search?name=${q(city)}&count=1&language=pt`);
  const p = g.results?.[0];
  if (!p) return null;
  const w = await jget(`https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3`);
  return { place: `${p.name}${p.admin1 ? ", " + p.admin1 : ""} — ${p.country}`, ...w };
}
export const WMO = { 0: "céu limpo ☀️", 1: "quase limpo 🌤", 2: "parcialmente nublado ⛅", 3: "nublado ☁️", 45: "neblina 🌫", 48: "neblina 🌫", 51: "garoa leve 🌦", 53: "garoa 🌦", 55: "garoa forte 🌧", 61: "chuva fraca 🌧", 63: "chuva 🌧", 65: "chuva forte 🌧", 71: "neve fraca ❄️", 73: "neve ❄️", 75: "neve forte ❄️", 80: "pancadas de chuva 🌦", 81: "pancadas fortes 🌧", 82: "temporal ⛈", 95: "trovoada ⛈", 96: "trovoada com granizo ⛈", 99: "trovoada forte ⛈" };
export async function translate(text, to = "pt") {
  const r = await jget(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${q(to)}&dt=t&q=${q(text)}`);
  return { text: r[0].map((x) => x[0]).join(""), from: r[2] };
}
export async function jikan(kind, query) {
  const r = await jget(`https://api.jikan.moe/v4/${kind}?q=${q(query)}&limit=1${kind === "anime" ? "&sfw=true" : ""}`);
  return r.data?.[0] || null;
}

// ---------- IA (Gemini) ----------
export const geminiKey = () => G.geminiKey || process.env.GEMINI_API_KEY || "";
export function setGeminiKey(k) { G.geminiKey = k; saveG(); }
export async function gemini(prompt, { system, inline } = {}) {
  const key = geminiKey();
  if (!key) throw new Error("NO_KEY");
  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const parts = [{ text: prompt }];
  if (inline) parts.push({ inline_data: { mime_type: inline.mime, data: inline.buffer.toString("base64") } });
  const body = { contents: [{ role: "user", parts }], ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}) };
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || `HTTP ${r.status}`);
  return j.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "(sem resposta)";
}
