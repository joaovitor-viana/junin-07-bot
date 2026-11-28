import { bundle, phoneOf, findPart } from "../../lib/ctx.js";
import { toMp3, toPtt, hdImage } from "../../lib/fx.js";
import { bget } from "../../lib/net.js";
import { bioOf, profilePic } from "../../lib/people.js";
import { G, GR, ownerNumber, saveU, U } from "../../lib/state.js";
import { calc, dayKey, dur, fmtNum, num, pick, pct, rnd, strip } from "../../lib/text.js";
import { gemini, translate } from "../../lib/web.js";
import { jget } from "../../lib/net.js";
import { CANTADAS, CONSELHOS, FATOS, SIGNOS, SIMI_FALLBACK } from "../../data/textos.js";
import { botName, ownerName } from "../../lib/menus.js";
import { toSticker } from "../../lib/webp.js";

const started = Date.now();
const guard = (fn) => async (c) => { try { await fn(c); } catch (e) { await c.say(`❌ Não consegui: ${String(e.message).slice(0, 160)}`); } };
const toOwner = async (c, tag, body) => {
  const o = ownerNumber();
  if (!o) return c.say("⚠️ O dono ainda não definiu o número (use *numero_dono*).");
  await c.sock.sendMessage(`${o}@s.whatsapp.net`, { text: `*${tag}*\nDe: @${c.senderNum} (${c.pushname})\n${c.isGroup ? `Grupo: ${c.from}\n` : ""}\n${body}`, mentions: [c.sender] });
  await c.say("✅ Enviado ao dono. Obrigado! 💖");
};
async function statsText(c, jid) {
  const meta = await c.meta(), p = findPart(meta, [jid]);
  const k = phoneOf(p) || num(jid), u = U[num(jid)] || U[k] || {};
  const g = c.gdata, cnt = g?.counts[num(jid)] || g?.counts[k];
  const admin = p?.admin ? "Sim 👑" : "Não";
  return `*👤 PERFIL — @${num(jid)}*\n\n• Nick: ${u.nick || "—"}\n• Mensagens aqui: ${cnt?.n ?? 0}\n• Advertências: ${g?.advs[num(jid)] ?? 0}/3\n• Admin: ${admin}\n• Gold: ${fmtNum(u.gold || 0)} 💰 • Pontos: ${u.pontos || 0}\n• VIP: ${G.vip.includes(num(jid)) ? "Sim 💎" : "Não"}`;
}

export default bundle("membros", {
  perfil: guard(async (c) => {
    const jid = c.target() || c.sender;
    const [pic, bio] = await Promise.all([profilePic(c.sock, jid), bioOf(c.sock, jid)]);
    const t = `${await statsText(c, jid)}\n• Bio: ${bio || "—"}`;
    await (pic ? c.send({ image: pic, caption: t, mentions: [jid] }) : c.say(t, [jid]));
  }),
  me: guard(async (c) => c.say(await statsText(c, c.sender), [c.sender])),
  check: { needsArg: "@usuario", run: guard(async (c) => { const j = c.target(); await c.say(await statsText(c, j), [j]); }) },
  hd: guard(async (c) => {
    const m = c.media(["image"]);
    if (!m) return c.say("Envie ou marque uma *imagem* com o comando.");
    c.react("⏳");
    await c.send({ image: await hdImage(await c.download(m)), caption: "✨ Imagem ampliada 2x + nitidez" });
  }),
  simi: { needsArg: '"fale algo"', run: guard(async (c) => {
    try { await c.say(await gemini(c.text, { system: "Você é a Simi, uma amiga bem-humorada de WhatsApp. Responda em português do Brasil com no máximo 2 frases, de forma divertida e sem ofender ninguém." })); }
    catch { await c.say(pick(SIMI_FALLBACK)); }
  }) },
  printsite: { needsArg: "url", run: guard(async (c) => {
    let u = c.args[0]; if (!/^https?:\/\//i.test(u)) u = "https://" + u;
    c.react("📸");
    await c.send({ image: await bget(`https://image.thum.io/get/width/1280/crop/800/noanimate/${u}`, { timeout: 60000 }), caption: `📸 ${u}` });
  }) },
  totext: guard(async (c) => {
    const m = c.media(["audio", "video"]);
    if (!m) return c.say("Marque um *áudio* ou *vídeo* com o comando.");
    c.react("📝");
    const mp3 = await toMp3(await c.download(m));
    const t = await gemini("Transcreva fielmente este áudio em português. Responda apenas com a transcrição.", { inline: { mime: "audio/mp3", buffer: mp3 } });
    await c.say(`📝 *Transcrição*\n\n${t}`);
  }),
  traduzir: guard(async (c) => {
    let lang = "pt", words = [...c.args];
    if (words[0] && /^[a-z]{2}(-[A-Za-z]{2})?$/.test(words[0]) && (words.length > 1 || c.quoted)) lang = words.shift();
    let text = words.join(" ") || c.quoted?.message?.conversation || c.quoted?.message?.extendedTextMessage?.text;
    if (!text) return c.say(`Uso: *${c.prefix}traduzir en bom dia* (ou marque uma mensagem). Veja *${c.prefix}idiomas*.`);
    const r = await translate(text, lang);
    await c.say(`🌐 *${r.from} → ${lang}*\n\n${r.text}`);
  }),
  wame: async (c) => c.say(`https://wa.me/${c.senderNum}${c.text ? "?text=" + encodeURIComponent(c.text) : ""}`),
  signo: { needsArg: '"virgem"', run: async (c) => {
    const s = SIGNOS[strip(c.args[0])];
    if (!s) return c.say(`❌ Signo inválido. Use: ${Object.keys(SIGNOS).join(", ")}`);
    await c.say(`*${s[0]}*\n📅 ${s[1]}\n🔥 Elemento: ${s[2]}\n✨ Perfil: ${s[3]}\n🍀 Número da sorte hoje: ${rnd(99) + 1}\n💞 Compatibilidade do dia: ${pct()}%`);
  } },
  tagme: async (c) => c.say(`@${c.senderNum} 👋`, [c.sender]),
  cantadas: async (c) => c.say(pick(CANTADAS)),
  fatos: async (c) => c.say(`🧠 *Você sabia?*\n\n${pick(FATOS)}`),
  conselho: async (c) => c.say(`💡 *Conselho*\n\n${pick(CONSELHOS)}`),
  moedas: guard(async (c) => {
    const r = await jget("https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,GBP-BRL,BTC-BRL,ARS-BRL");
    await c.say(`*💱 COTAÇÕES (em R$)*\n\n${Object.values(r).map((x) => `• ${x.name.split("/")[0]}: *R$ ${Number(x.bid).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}* (${x.pctChange}%)`).join("\n")}`);
  }),
  status: async (c) => {
    const t0 = Date.now(); await c.react("✅");
    await c.say(`*📊 STATUS*\n\n• Bot: ${botName()}\n• Online: ${dur(Date.now() - started)}\n• RAM: ${(process.memoryUsage().rss / 1048576).toFixed(0)} MB\n• Latência: ${Date.now() - t0} ms\n• Grupos registrados: ${Object.keys(GR).length}\n• Usuários: ${Object.keys(U).length}\n• Node ${process.version}`);
  },
  contar: async (c) => {
    const t = c.text || c.quoted?.message?.conversation || c.quoted?.message?.extendedTextMessage?.text || "";
    if (!t) return c.say("Envie um texto ou marque uma mensagem.");
    await c.say(`*🔢 CONTAGEM*\n\n• Caracteres: ${t.length}\n• Palavras: ${t.trim().split(/\s+/).length}\n• Linhas: ${t.split("\n").length}`);
  },
  tabela: async (c) => {
    const u = c.user;
    await c.say(`*📋 SUA TABELA*\n\n• Nick: ${u.nick || "—"}\n• Mensagens (total): ${u.msgs}\n• Gold: ${fmtNum(u.gold)} 💰\n• Pontos: ${u.pontos}\n• Ausente: ${u.afk ? "sim" : "não"}`);
  },
  tabelagp: { group: true, run: async (c) => {
    const meta = await c.meta(), top = Object.entries(c.gdata.counts).sort((a, b) => b[1].n - a[1].n).slice(0, 10);
    const total = Object.values(c.gdata.counts).reduce((s, x) => s + x.n, 0);
    await c.say(`*📋 TABELA — ${meta?.subject || "Grupo"}*\n\n👥 Membros: ${meta?.participants.length}\n💬 Mensagens: ${fmtNum(total)}\n\n*Top 10*\n${top.map(([n, v], i) => `${i + 1}. @${n} — ${v.n}`).join("\n") || "—"}`, top.map(([n]) => `${n}@s.whatsapp.net`));
  } },
  ptvmsg: guard(async (c) => {
    const m = c.media(["video"]);
    if (!m) return c.say("Envie ou marque um *vídeo* com o comando.");
    await c.sock.sendMessage(c.from, { video: await c.download(m), ptv: true, mimetype: "video/mp4" }, { quoted: c.info });
  }),
  afk: async (c) => { c.user.afk = { text: c.text, at: Date.now() }; saveU(); await c.say(`💤 @${c.senderNum} agora está *ausente*${c.text ? `: ${c.text}` : ""}`, [c.sender]); },
  suicidio: async (c) => c.say("💛 *Você não está sozinho(a).*\n\nSe você está pensando em se machucar ou tirar a própria vida, procure ajuda agora:\n\n📞 *CVV — 188* (24h, gratuito, sigilo)\n💬 Chat: cvv.org.br\n🚑 *SAMU — 192* / emergência: *190*\n\nFale com alguém de confiança. Sua vida importa. 🫶"),
  falar: { needsArg: '"texto"', run: guard(async (c) => {
    let lang = "pt", w = [...c.args];
    if (/^[a-z]{2}(-[A-Za-z]{2})?$/.test(w[0]) && w.length > 1) lang = w.shift();
    const text = w.join(" ").slice(0, 200);
    const mp3 = await bget(`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(text)}`);
    await c.send({ audio: await toPtt(mp3), mimetype: "audio/ogg; codecs=opus", ptt: true });
  }) },
  nick: { needsArg: '"seu nick"', run: async (c) => { c.user.nick = c.text.slice(0, 24); saveU(); await c.say(`✅ Seu nick agora é *${c.user.nick}*`); } },
  rankativo: { group: true, run: async (c) => rank(c, false) },
  rankinativo: { group: true, run: async (c) => rank(c, true) },
  admins: { group: true, run: async (c) => {
    const m = await c.meta(), a = m.participants.filter((p) => p.admin);
    await c.say(`*👑 ADMINS (${a.length})*\n\n${a.map((p) => `• @${num(p.id)}${p.admin === "superadmin" ? " 👑" : ""}`).join("\n")}`, a.map((p) => p.id));
  } },
  bug: { needsArg: '"descrição"', run: (c) => toOwner(c, "🐛 BUG", c.text) },
  sugestao: { needsArg: '"ideia"', run: (c) => toOwner(c, "💡 SUGESTÃO", c.text) },
  avalie: { needsArg: '"1/10"', run: (c) => {
    const n = parseInt(c.args[0]); if (!(n >= 1 && n <= 10)) return c.say("Dê uma nota de *1 a 10*. Ex.: *avalie 10*");
    return toOwner(c, `⭐ AVALIAÇÃO ${n}/10`, c.args.slice(1).join(" ") || "(sem comentário)");
  } },
  convite: { needsArg: '"link do grupo"', run: (c) => toOwner(c, "📩 CONVITE", c.text) },
  listavip: async (c) => c.say(`*💎 VIPs (${G.vip.length})*\n\n${G.vip.map((n) => `• @${n}`).join("\n") || "Nenhum."}`, G.vip.map((n) => `${n}@s.whatsapp.net`)),
  emoji: { needsArg: '"🥺+🥵"', run: guard(async (c) => {
    const key = process.env.TENOR_API_KEY;
    if (!key) return c.say("🔑 Defina TENOR_API_KEY (grátis no Google Cloud) para usar o *emoji* mix.");
    const [a, b] = c.text.split("+").map((x) => x.trim());
    if (!a || !b) return c.say("Uso: *emoji 🥺+🥵*");
    const r = await jget(`https://tenor.googleapis.com/v2/featured?key=${key}&contentfilter=high&media_filter=png_transparent&component=proactive&collection=emoji_kitchen_v5&q=${encodeURIComponent(a)}_${encodeURIComponent(b)}`);
    const url = r.results?.[0]?.media_formats?.png_transparent?.url;
    if (!url) return c.say("❌ Essa combinação não existe.");
    await c.send({ sticker: await toSticker(await bget(url), { kind: "image", pack: botName(), author: c.pushname }) });
  }) },
  repetir: { needsArg: '"texto"', run: async (c) => c.say(Array(Math.max(1, Math.min(60, Math.floor(400 / c.text.length)))).fill(c.text).join(" ")) },
  criador: async (c) => c.say(`*👨‍💻 CRIADOR*\n\nBot *${botName()}* criado por *${ownerName()}*.${ownerNumber() ? `\n📞 wa.me/${ownerNumber()}` : ""}`),
  sn: { needsArg: '"pergunta"', run: async (c) => { const v = pct(); await c.say(`🎱 *${c.text}*\n\n${v >= 50 ? "✅ *Sim*" : "❌ *Não*"} (${v}% de certeza)`); } },
  calcular: { needsArg: '"2+2"', run: async (c) => {
    try { const r = calc(c.text); await c.say(`🧮 ${c.text} = *${Number.isInteger(r) ? r : r.toFixed(6).replace(/0+$/, "")}*`); } catch (e) { await c.say(`❌ ${e.message}. Use números e + - * / ^ % ( )`); }
  } },
  dono: async (c) => {
    const o = ownerNumber();
    if (!o) return c.say("⚠️ O número do dono ainda não foi definido.");
    await c.send({ contacts: { displayName: ownerName(), contacts: [{ vcard: `BEGIN:VCARD\nVERSION:3.0\nFN:${ownerName()}\nTEL;type=CELL;waid=${o}:+${o}\nEND:VCARD` }] } });
  },
  alugar: async (c) => c.say(`*🏷️ ALUGUEL DO BOT*\n\nQuer o *${botName()}* no seu grupo?\nFale com o dono: ${ownerNumber() ? "wa.me/" + ownerNumber() : ownerName()}`),
});

async function rank(c, inactive) {
  const meta = await c.meta(), g = c.gdata;
  const rows = meta.participants.map((p) => { const k = num(p.id), v = g.counts[k] || g.counts[phoneOf(p)]; return { id: p.id, n: v?.n || 0, last: v?.last || 0 }; });
  rows.sort((a, b) => (inactive ? a.n - b.n || a.last - b.last : b.n - a.n)).splice(15);
  await c.say(`*${inactive ? "😴 MAIS INATIVOS" : "🔥 MAIS ATIVOS"}*\n\n${rows.map((r, i) => `${i + 1}. @${num(r.id)} — ${r.n} msgs`).join("\n")}`, rows.map((r) => r.id));
}
void dayKey;
