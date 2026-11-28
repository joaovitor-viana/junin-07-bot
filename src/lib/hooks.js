// Ganchos de mensagem/eventos: contador, AFK, mutes, antis, boas-vindas, anticall, agendador, jogos.
import { PREFIX } from "../config.js";
import { createLogger } from "../utils/logger.js";
import { unwrap } from "../utils/message.js";
import { buildCtx, dropMeta, findPart, groupMeta, isAdminPart, phoneOf } from "./ctx.js";
import { G, U, group, GR, isOwnerNum, saveG, saveGR, saveU, user } from "./state.js";
import { dayKey, hhmm, num, strip } from "./text.js";
import { buttonIdOf } from "./buttons.js";

const log = createLogger("hooks");
export const gameHooks = []; // (c) => boolean | Promise<boolean>
const attached = new WeakSet();
let currentSock = null;
const LINK = /(https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(com|net|org|io|xyz|me|br|gg|ly|co|app|site|online|tk|ml|ga|cf|link|info)(\/\S*)?\b/i;
const GROUPLINK = /chat\.whatsapp\.com\/[A-Za-z0-9]{10,}/i;
const floods = new Map();

export const welcomeText = (tpl, { nome, grupo, desc }) => tpl.replaceAll("#nome#", nome).replaceAll("#grupo#", grupo).replaceAll("#desc#", desc || "");

export async function addAdv(c, jid, motivo) {
  const g = c.gdata, k = num(jid);
  g.advs[k] = (g.advs[k] || 0) + 1;
  saveGR();
  const n = g.advs[k];
  await c.say(`⚠️ *ADVERTÊNCIA* ⚠️\n\n@${k} recebeu uma advertência (${n}/3).\nMotivo: ${motivo}`, [jid]);
  if (n >= 3) {
    delete g.advs[k]; saveGR();
    await c.say(`🚫 @${k} atingiu *3/3* advertências e será removido.`, [jid]);
    await c.sock.groupParticipantsUpdate(c.from, [jid], "remove").catch(() => {});
  }
}

async function punish(c, kind, motivo, { adv = false } = {}) {
  const key = c.info.key;
  await c.sock.sendMessage(c.from, { delete: { remoteJid: c.from, fromMe: false, id: key.id, participant: key.participant } }).catch(() => {});
  const sender = c.sender;
  if (c.gdata.anti.autoban) {
    await c.say(`🚫 @${num(sender)} foi removido: ${motivo}`, [sender]);
    return c.sock.groupParticipantsUpdate(c.from, [sender], "remove").catch(() => {});
  }
  if (adv) return addAdv(c, sender, motivo);
  await c.say(`⚠️ @${num(sender)}, ${motivo}`, [sender]);
}

async function groupHooks(c, content, text) {
  const { sock, info, from, gdata: g } = c;
  const key = info.key;
  // grupo banido / aluguel expirado: só o dono usa
  const isCmd = text.startsWith(PREFIX);
  if (!c.isOwner) {
    if (g.banned && isCmd) return true;
    const rent = g.rental;
    if (isCmd && ((G.rentalGlobal && !rent) || (rent && rent.until < Date.now()))) {
      const day = dayKey();
      if (g._rentWarn !== day) { g._rentWarn = day; await c.say("⚠️ *ALUGUEL EXPIRADO*\n\nO período de uso do bot neste grupo acabou. Fale com o dono para renovar 💸"); }
      return true;
    }
  }
  const phone = num(c.sender);
  const admin = await c.isAdmin();
  const part = findPart(await groupMeta(sock, from), c.ids);
  const realPhone = part ? phoneOf(part) : phone;
  const exempt = admin || g.whitelist.includes(realPhone) || g.whitelist.includes(phone);

  // mute
  if (!exempt && (g.mutes.includes(phone) || g.mutes.includes(realPhone))) {
    await sock.sendMessage(from, { delete: { remoteJid: from, fromMe: false, id: key.id, participant: key.participant } }).catch(() => {});
    return true;
  }
  // contador + ouro diário
  const cnt = (g.counts[phone] ||= { n: 0, first: Date.now(), last: 0, name: "" });
  cnt.n++; cnt.last = Date.now(); cnt.name = info.pushName || cnt.name;
  const u = user(c.sender); u.msgs++;
  const today = dayKey();
  if (u.last.daily !== today) { u.last.daily = today; u.gold += 10; saveU(); }
  saveGR();
  // AFK
  const myAfk = u.afk;
  if (myAfk && !isCmd) {
    u.afk = null; saveU();
    await c.say(`👋 @${phone} voltou da ausência!${myAfk.text ? `\n_Motivo:_ ${myAfk.text}` : ""}`, [c.sender]);
  }
  for (const m of c.mentioned) {
    const mu = U[num(m)];
    if (mu?.afk) await c.say(`💤 @${num(m)} está ausente${mu.afk.text ? `: ${mu.afk.text}` : ""}\n_há ${Math.round((Date.now() - mu.afk.at) / 60000)} min_`, [m]);
  }

  const bot = await c.isBotAdmin();
  const A = g.anti;
  if (bot && !exempt) {
    const has = (k) => !!content?.[k];
    const isParceria = () => {
      const p = g.parceria[realPhone] || g.parceria[phone];
      if (!p) return false;
      if (p.day !== today) { p.day = today; p.used = 0; }
      if (p.used >= p.limit) return false;
      p.used++; saveGR(); return true;
    };
    const kinds = [
      ["antiimg", has("imageMessage"), "imagens não são permitidas aqui."],
      ["antivideo", has("videoMessage"), "vídeos não são permitidos aqui."],
      ["antiaudio", has("audioMessage"), "áudios não são permitidos aqui."],
      ["antidoc", has("documentMessage"), "documentos não são permitidos aqui."],
      ["antisticker", has("stickerMessage"), "figurinhas não são permitidas aqui."],
      ["anti_notas", has("ptvMessage"), "vídeos de nota não são permitidos aqui."],
      ["anticontato", has("contactMessage") || has("contactsArrayMessage"), "contatos não são permitidos aqui."],
      ["antiloc", has("locationMessage") || has("liveLocationMessage"), "localização não é permitida aqui."],
      ["anticatalogo", has("productMessage") || has("orderMessage"), "catálogos não são permitidos aqui."],
      ["antibots", String(key.id).startsWith("BAE5"), "bots não são permitidos aqui."],
      ["antimarcar", c.mentioned.length >= 15, "marcação em massa não é permitida."],
    ];
    for (const [k, hit, why] of kinds) if (A[k] && hit) { await punish(c, k, why); return true; }
    const isGp = GROUPLINK.test(text), isLink = LINK.test(text);
    if ((A.advlinkgp || A.antilinkgp) && isGp && !isParceria()) { await punish(c, "linkgp", "links de grupo não são permitidos.", { adv: !!A.advlinkgp }); return true; }
    if ((A.advlink || A.antilink) && isLink && !isParceria()) { await punish(c, "link", "links não são permitidos.", { adv: !!A.advlink }); return true; }
    if (A.antipalavra && g.badwords.some((w) => strip(text).includes(strip(w)))) { await punish(c, "palavra", "palavra proibida."); return true; }
    if (A.limitexto && text.length > A.limitexto) { await punish(c, "limitexto", `mensagem acima de ${A.limitexto} caracteres.`); return true; }
    if (G.maxChars && text.length > G.maxChars) { await punish(c, "maxchars", `mensagem muito grande (limite ${G.maxChars}).`); return true; }
    if (A.advflood) {
      const k = `${from}:${phone}`, arr = (floods.get(k) || []).filter((t) => Date.now() - t < 8000);
      arr.push(Date.now()); floods.set(k, arr);
      if (arr.length >= 7) { floods.delete(k); await addAdv(c, c.sender, "flood de mensagens"); return true; }
    }
  }
  // x9 de visualização única
  if (A.x9viewonce && (info.message?.viewOnceMessage || info.message?.viewOnceMessageV2 || info.message?.viewOnceMessageV2Extension)) {
    const m = content?.imageMessage ? { kind: "image", msg: content.imageMessage } : content?.videoMessage ? { kind: "video", msg: content.videoMessage } : null;
    if (m) {
      const { downloadMedia } = await import("./ctx.js");
      const buf = await downloadMedia(m).catch(() => null);
      if (buf) await sock.sendMessage(from, { [m.kind]: buf, caption: `👁️ *X9 visualização única* de @${phone}`, mentions: [c.sender] }, { quoted: info });
    }
  }
  // autosticker
  if (A.autosticker && !isCmd && (content?.imageMessage || content?.videoMessage)) {
    const { toSticker } = await import("./webp.js");
    const { downloadMedia } = await import("./ctx.js");
    const kind = content.imageMessage ? "image" : "video";
    const m = { kind, msg: content[kind + "Message"] };
    if (kind === "video" && (m.msg.seconds || 0) > 10) return false;
    const buf = await downloadMedia(m).catch(() => null);
    if (buf) {
      const { botName } = await import("./menus.js");
      const st = await toSticker(buf, { kind, pack: botName(), author: info.pushName || "" }).catch(() => null);
      if (st) await sock.sendMessage(from, { sticker: st }, { quoted: info });
    }
    return false;
  }
  // figurinha vinculada a comando
  if (content?.stickerMessage?.fileSha256) {
    const sha = Buffer.from(content.stickerMessage.fileSha256).toString("base64");
    const cmd = g.stickerCmds?.[sha] || G.stickerCmds?.[sha];
    if (cmd) { await runCommandText(sock, info, PREFIX + cmd); return true; }
  }
  // autoresposta
  if (A.autoresposta && !isCmd && text) {
    const r = g.autoresp[strip(text.trim())];
    if (r) { await c.say(r); return false; }
  }
  // auto download de links
  if (A.autodl && !isCmd && /(tiktok\.com|instagram\.com|facebook\.com|fb\.watch)/i.test(text)) {
    const url = text.match(/https?:\/\/\S+/)?.[0];
    if (url) { const { autoDownload } = await import("./dl.js"); autoDownload(c, url).catch((e) => log.warn("autodl:", e.message)); }
  }
  return false;
}

export async function runCommandText(sock, info, text) {
  const { onMessagesUpsert } = await import("../loader.js");
  const fake = { ...info, message: { conversation: text }, messageTimestamp: Math.floor(Date.now() / 1000) };
  await onMessagesUpsert(sock, { type: "notify", messages: [fake] });
}

/** Chamado pelo loader para toda mensagem. Retorna true = mensagem consumida (não executa comando). */
export async function runHooks(sock, info, { text, content }) {
  attach(sock);
  const bid = buttonIdOf(content); // clique em botão/lista → executa o comando
  if (bid && String(bid).startsWith(PREFIX) && !info.key.fromMe) { await runCommandText(sock, info, bid); return true; }
  const from = info.key.remoteJid, isGroup = from.endsWith("@g.us");
  const sender = info.key.participant || from;
  if (info.key.fromMe) return false;
  const c = buildCtx({
    sock, info, from, sender, args: text.split(/\s+/).filter(Boolean), prefix: PREFIX, pushname: info.pushName || "Usuário",
    reply: (t) => sock.sendMessage(from, { text: t }, { quoted: info }),
  });
  const isCmd = text.startsWith(PREFIX);
  if (!c.isOwner) {
    if (G.blocked.includes(num(sender)) || c.ids.some((i) => G.blocked.includes(i))) return true;
    if (G.botOff && isCmd) return true;
  }
  if (G.autoread) sock.readMessages([info.key]).catch(() => {});
  if (!isGroup) {
    if (G.antipv && !c.isOwner) {
      if (G.antipv === 3) { await sock.updateBlockStatus(sender, "block").catch(() => {}); return true; }
      if (G.antipv === 2 && isCmd) { await c.say("*No momento não estou disponível para privados 🙇‍♀️*"); return true; }
      if (G.antipv === 1) return true;
    }
    for (const h of gameHooks) if (await h(c, text)) return true;
    return false;
  }
  c.gdata = group(from);
  if (await groupHooks(c, content, text)) return true;
  for (const h of gameHooks) if (await h(c, text)) return true;
  return false;
}

// ---------------- eventos ----------------
function attach(sock) {
  currentSock = sock;
  if (attached.has(sock)) return;
  attached.add(sock);
  sock.ev.on("group-participants.update", (ev) => onParticipants(sock, ev).catch((e) => log.warn("participants:", e.message)));
  sock.ev.on("call", (calls) => onCall(sock, calls).catch(() => {}));
  startScheduler();
}

async function onParticipants(sock, { id: gid, participants, action }) {
  const g = group(gid);
  dropMeta(gid);
  const meta = await groupMeta(sock, gid, true);
  const list = (participants || []).map((p) => (typeof p === "string" ? { id: p } : p));
  for (const p of list) {
    const jid = p.id || p.jid;
    const phone = num(p.phoneNumber || jid);
    if (action === "add") {
      if (g.blacklist.includes(phone) || G.gblacklist.includes(phone)) {
        await sock.groupParticipantsUpdate(gid, [jid], "remove").catch(() => {});
        await sock.sendMessage(gid, { text: `🚫 @${num(jid)} está na *lista negra* e foi removido.`, mentions: [jid] });
        continue;
      }
      if (g.anti.antifake && /^\d{8,}$/.test(phone) && !phone.startsWith("55") && String(p.phoneNumber || jid).endsWith("@s.whatsapp.net")) {
        await sock.groupParticipantsUpdate(gid, [jid], "remove").catch(() => {});
        continue;
      }
      if (g.welcome.on) {
        const body = welcomeText(g.welcome.text || "Olá #nome#! 🎉\nSeja bem-vindo(a) ao *#grupo#*.", { nome: `@${num(jid)}`, grupo: meta?.subject || "grupo", desc: meta?.desc });
        await sendWithImage(sock, gid, g.welcome.img, body, [jid]);
      }
    } else if (action === "remove" && g.welcome.leaveOn) {
      const body = welcomeText(g.welcome.leaveText || "😢 #nome# saiu do *#grupo#*.", { nome: `@${num(jid)}`, grupo: meta?.subject || "grupo", desc: "" });
      await sendWithImage(sock, gid, g.welcome.leaveImg, body, [jid]);
    } else if ((action === "promote" || action === "demote") && g.anti.x9adm) {
      await sock.sendMessage(gid, { text: `${action === "promote" ? "⬆️ *PROMOVIDO*" : "⬇️ *REBAIXADO*"}: @${num(jid)}`, mentions: [jid] });
    }
  }
}
async function sendWithImage(sock, gid, imgB64, text, mentions) {
  if (imgB64) return sock.sendMessage(gid, { image: Buffer.from(imgB64, "base64"), caption: text, mentions });
  return sock.sendMessage(gid, { text, mentions });
}
async function onCall(sock, calls) {
  if (!G.anticall) return;
  for (const call of calls) {
    if (call.status !== "offer" || isOwnerNum(call.from)) continue;
    await sock.rejectCall(call.id, call.from).catch(() => {});
    await sock.sendMessage(call.from, { text: "Você não tem permissão de me ligar 📵" }).catch(() => {});
  }
}

// ---------------- agendador: opengp/closegp ----------------
let sched = null;
function startScheduler() {
  if (sched) return;
  sched = setInterval(async () => {
    const now = hhmm(), day = dayKey();
    for (const [gid, g] of Object.entries(GR)) {
      for (const [field, mode, msg] of [["openAt", "not_announcement", "🔓 *Grupo aberto!* Todos podem enviar mensagens."], ["closeAt", "announcement", "🔒 *Grupo fechado!* Somente admins podem enviar mensagens."]]) {
        if (g[field] === now && g[`_ran_${field}`] !== day + now) {
          g[`_ran_${field}`] = day + now;
          try { await currentSock.groupSettingUpdate(gid, mode); await currentSock.sendMessage(gid, { text: msg }); } catch (e) { log.warn(`agendador ${gid}: ${e.message}`); }
        }
      }
    }
  }, 20_000);
  sched.unref?.();
}
void isAdminPart; void saveG;
