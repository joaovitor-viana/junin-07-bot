import { PREFIX } from "../config.js";
import { getContextInfo, unwrap } from "../utils/message.js";
import { getFileBuffer } from "../utils/media.js";
import { G, group, isOwnerNum, isVip, user } from "./state.js";
import { num, strip } from "./text.js";

const metaCache = new Map();
export async function groupMeta(sock, gid, force = false) {
  const c = metaCache.get(gid);
  if (!force && c && Date.now() - c.t < 60_000) return c.m;
  try {
    const m = await sock.groupMetadata(gid);
    metaCache.set(gid, { m, t: Date.now() });
    return m;
  } catch { return c?.m || null; }
}
export const dropMeta = (gid) => metaCache.delete(gid);

const pIds = (p) => [p.id, p.lid, p.phoneNumber, p.jid, p.pn].filter(Boolean).map(num);
export const senderIds = (info) =>
  [info.key.participant, info.key.participantAlt, info.participant, info.key.remoteJidAlt, info.key.remoteJid].filter(Boolean).map(num);
export const botIds = (sock) => [sock.user?.id, sock.user?.lid, sock.user?.jid].filter(Boolean).map(num);
export const findPart = (meta, ids) => {
  const set = new Set(ids.filter(Boolean).map(num));
  return meta?.participants?.find((p) => pIds(p).some((x) => set.has(x)));
};
export const isAdminPart = (p) => !!p && (p.admin === "admin" || p.admin === "superadmin");
/** Número "real" do participante (telefone), quando disponível. */
export const phoneOf = (p) => num(p?.phoneNumber || p?.jid || (String(p?.id).endsWith("@s.whatsapp.net") ? p.id : "") || p?.id);

export function mentionedOf(info) {
  const ci = getContextInfo(unwrap(info.message));
  return ci?.mentionedJid || [];
}
export function quotedOf(info) {
  const ci = getContextInfo(unwrap(info.message));
  if (!ci?.quotedMessage) return null;
  return { participant: ci.participant, id: ci.stanzaId, message: unwrap(ci.quotedMessage), raw: ci.quotedMessage };
}

const KINDS = { imageMessage: "image", videoMessage: "video", audioMessage: "audio", stickerMessage: "sticker", documentMessage: "document" };
/** Procura mídia na mensagem ou na citada. wanted: ["image","video"...] */
export function findMedia(info, wanted) {
  const cands = [unwrap(info.message), quotedOf(info)?.message];
  for (const c of cands) {
    if (!c) continue;
    for (const [k, kind] of Object.entries(KINDS)) if (c[k] && (!wanted || wanted.includes(kind))) return { kind, msg: c[k], holder: c };
  }
  return null;
}
export const downloadMedia = (m) => getFileBuffer(m.msg, m.kind);

export function buildCtx(base) {
  const { sock, info, from, sender, args } = base;
  const isGroup = from.endsWith("@g.us");
  const text = args.join(" ").trim();
  const ids = senderIds(info);
  const c = {
    ...base, isGroup, text, ids,
    senderNum: num(sender),
    isOwner: info.key.fromMe || ids.some(isOwnerNum),
    isVip: ids.some(isVip),
    mentioned: mentionedOf(info),
    quoted: quotedOf(info),
    user: user(sender),
    gdata: isGroup ? group(from) : null,
    say: (t, mentions = []) => sock.sendMessage(from, { text: t, mentions }, { quoted: info }),
    send: (content, opts = {}) => sock.sendMessage(from, content, { quoted: info, ...opts }),
    meta: () => (isGroup ? groupMeta(sock, from) : Promise.resolve(null)),
    async isAdmin() { const m = await groupMeta(sock, from); return c.isOwner || isAdminPart(findPart(m, ids)); },
    async isBotAdmin() { const m = await groupMeta(sock, from); return isAdminPart(findPart(m, botIds(sock))); },
    async isLeader() { return c.isOwner || (c.gdata?.leaders || []).some((l) => ids.includes(l)); },
    media: (wanted) => findMedia(info, wanted),
    download: downloadMedia,
    /** alvo: 1ª menção, ou autor da mensagem citada, ou número digitado nos args. */
    target() {
      if (c.mentioned[0]) return c.mentioned[0];
      if (c.quoted?.participant) return c.quoted.participant;
      const d = args.map((a) => a.replace(/\D/g, "")).find((a) => a.length >= 8);
      return d ? `${d}@s.whatsapp.net` : null;
    },
    mention: (jid) => `@${num(jid)}`,
  };
  return c;
}

/** Converte um JID qualquer para o id canônico do participante no grupo (ou o próprio). */
export async function canonical(sock, gid, jid) {
  const m = await groupMeta(sock, gid);
  return findPart(m, [jid])?.id || jid;
}

// ---------------- bundle: agrupa comandos com permissões ----------------
const cooldowns = new Map();

export function bundle(name, defs, { category = name } = {}) {
  const table = new Map();
  for (const [k, v] of Object.entries(defs)) {
    const d = typeof v === "function" ? { run: v } : v;
    table.set(k.toLowerCase(), d);
    table.set(strip(k), d); // aceita sem acento (ex.: dicionario)
  }
  const commands = [...table.keys()];
  return {
    name, category, description: name, commands, usage: name, defs: table,
    async handle(base) {
      const cmd = base.command;
      const def = table.get(cmd);
      if (!def) return;
      const c = buildCtx(base);
      const fail = (t) => c.reply(t);
      // bloqueios globais
      if (!c.isOwner) {
        if (G.blockedCmds.includes(cmd)) return fail("🔒 *COMANDO INDISPONÍVEL PARA USO!!* 🙅‍♀️");
        if (c.isGroup && c.gdata.blockedCmds.includes(cmd)) return fail("*COMANDO INDISPONÍVEL PARA USO NESTE GRUPO!!* 🙅‍♀️");
      }
      if (def.owner && !c.isOwner) return fail("*COMANDO APENAS PARA MEU DONO.* 🤦‍♀️");
      if ((def.vip || G.vipCmds.includes(cmd)) && !c.isOwner && !c.isVip) return fail("*COMANDO EXCLUSIVO APENAS PARA OS VIP.* 🍸💸");
      if ((def.group || def.admin || def.botAdmin) && !c.isGroup) return fail("🔒 *COMANDO DISPONÍVEL APENAS PARA GRUPOS.* 🙇‍♀️");
      if (c.isGroup && !c.isOwner) {
        if (c.gdata.anti.so_adm && !(await c.isAdmin()) && !(await c.isLeader())) return;
        const admOnly = def.admin || c.gdata.admOnlyCmds.includes(cmd);
        if (admOnly && !(await c.isAdmin()) && !(await c.isLeader())) return fail("*VOCÊ NÃO É ADM PARA EXECUTAR ESSE COMANDO!* 😾");
        if (c.gdata.cooldown && !(await c.isAdmin())) {
          const k = `${from_(c)}:${c.senderNum}`, last = cooldowns.get(k) || 0, wait = c.gdata.cooldown * 1000 - (Date.now() - last);
          if (wait > 0) return fail(`*❗Espere ${Math.ceil(wait / 1000)} segundos até executar o próximo comando.* ⏱️`);
          cooldowns.set(k, Date.now());
        }
      }
      if (def.botAdmin && !(await c.isBotAdmin())) return fail("*Eu preciso ser ADM do grupo* 🥺");
      if (def.rpg && c.isGroup && c.gdata.anti.modorpg === false) return fail("🎮 O *modo RPG* está desligado neste grupo.");
      if (def.needsArg && !c.text && !c.quoted && !c.mentioned.length)
        return fail(`ℹ️ Uso: *${PREFIX}${cmd}* ${def.needsArg === true ? "<texto>" : def.needsArg}`);
      await def.run(c);
    },
  };
}
const from_ = (c) => c.from;
