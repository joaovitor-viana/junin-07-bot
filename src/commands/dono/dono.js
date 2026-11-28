import { bundle, groupMeta } from "../../lib/ctx.js";
import { setGeminiKey } from "../../lib/web.js";
import { G, GR, U, saveG, saveGR, saveU, group, ownerNumber, user } from "../../lib/state.js";
import { dur, num, onOff } from "../../lib/text.js";
import { botName } from "../../lib/menus.js";

const O = (def) => ({ owner: true, ...def });
const guard = (fn) => async (c) => { try { await fn(c); } catch (e) { await c.say(`❌ Falha: ${String(e.message).slice(0, 150)}`); } };
const started = Date.now();
const digits = (c) => num(c.target() || "") || (c.args[0] || "").replace(/\D/g, "");
const addTo = (arr, v) => { if (!arr.includes(v)) arr.push(v); saveG(); };
const delFrom = (key, v) => { G[key] = G[key].filter((x) => x !== v); saveG(); };
const cmdName = (c) => (c.args[0] || "").replace(c.prefix, "").toLowerCase();
const flag = (key, label) => O({ run: async (c) => { G[key] = onOff(c.args[0], G[key]); saveG(); await c.say(`${G[key] ? "✅" : "❌"} *${label}* ${G[key] ? "ativado" : "desativado"}.`); } });

export default bundle("dono", {
  nome_bot: O({ needsArg: "nome", run: async (c) => { G.botName = c.text; saveG(); await c.say(`✅ Nome do bot: *${c.text}*`); } }),
  nick_dono: O({ needsArg: "nome", run: async (c) => { G.ownerName = c.text; saveG(); await c.say(`✅ Nome do dono: *${c.text}*`); } }),
  numero_dono: O({ needsArg: "55xxxxxxxxxxx", run: async (c) => { G.ownerNumber = c.args[0].replace(/\D/g, ""); saveG(); await c.say(`✅ Número do dono: *${G.ownerNumber}*`); } }),
  adddono: O({ run: async (c) => { const n = digits(c); if (!n) return c.say("Informe o número."); addTo(G.owners, n); await c.say(`👑 @${n} agora é dono.`, [`${n}@s.whatsapp.net`]); } }),
  deldono: O({ run: async (c) => { const n = digits(c); delFrom("owners", n); await c.say(`✅ @${n} não é mais dono.`, [`${n}@s.whatsapp.net`]); } }),
  setgemini: O({ needsArg: "CHAVE", run: async (c) => { setGeminiKey(c.args[0]); await c.say("✅ Chave da IA salva (apague a mensagem com a chave!)."); } }),
  addvip: O({ run: async (c) => { const n = digits(c); if (!n) return c.say("Marque ou informe o número."); addTo(G.vip, n); await c.say(`💎 @${n} agora é *VIP*.`, [`${n}@s.whatsapp.net`]); } }),
  delvip: O({ run: async (c) => { const n = digits(c); delFrom("vip", n); await c.say(`✅ VIP removido de @${n}.`, [`${n}@s.whatsapp.net`]); } }),
  servip: O({ run: async (c) => { addTo(G.vip, c.senderNum); await c.say("💎 Você agora é VIP."); } }),
  addcmdvip: O({ needsArg: "comando", run: async (c) => { addTo(G.vipCmds, cmdName(c)); await c.say(`💎 *${cmdName(c)}* agora é exclusivo VIP.`); } }),
  delcmdvip: O({ needsArg: "comando", run: async (c) => { delFrom("vipCmds", cmdName(c)); await c.say(`✅ *${cmdName(c)}* liberado.`); } }),
  block: O({ run: guard(async (c) => { const n = digits(c); if (!n) return c.say("Informe o número."); addTo(G.blocked, n); await c.sock.updateBlockStatus(`${n}@s.whatsapp.net`, "block").catch(() => {}); await c.say(`🚫 ${n} bloqueado.`); }) }),
  unblock: O({ run: guard(async (c) => { const n = digits(c); delFrom("blocked", n); await c.sock.updateBlockStatus(`${n}@s.whatsapp.net`, "unblock").catch(() => {}); await c.say(`✅ ${n} desbloqueado.`); }) }),
  listablock: O({ run: async (c) => c.say(`*🚫 BLOQUEADOS*\n\n${G.blocked.join("\n") || "Nenhum."}`) }),
  blockcmd: O({ group: true, needsArg: "comando", run: async (c) => { addTo(c.gdata.blockedCmds, cmdName(c)); saveGR(); await c.say(`🔒 *${cmdName(c)}* bloqueado neste grupo.`); } }),
  unblockcmd: O({ group: true, needsArg: "comando", run: async (c) => { c.gdata.blockedCmds = c.gdata.blockedCmds.filter((x) => x !== cmdName(c)); saveGR(); await c.say(`🔓 *${cmdName(c)}* liberado.`); } }),
  listacmdblock: O({ group: true, run: async (c) => c.say(`*🔒 BLOQUEADOS NO GRUPO*\n\n${c.gdata.blockedCmds.join(", ") || "Nenhum."}`) }),
  blockcmdg: O({ needsArg: "comando", run: async (c) => { addTo(G.blockedCmds, cmdName(c)); await c.say(`🔒 *${cmdName(c)}* bloqueado globalmente.`); } }),
  unblockcmdg: O({ needsArg: "comando", run: async (c) => { delFrom("blockedCmds", cmdName(c)); await c.say(`🔓 *${cmdName(c)}* liberado.`); } }),
  listacmdg: O({ run: async (c) => c.say(`*🔒 BLOQUEADOS GLOBAIS*\n\n${G.blockedCmds.join(", ") || "Nenhum."}`) }),
  bangp: O({ group: true, run: async (c) => { c.gdata.banned = true; saveGR(); await c.say("🚫 Bot desativado neste grupo."); } }),
  unbangp: O({ run: async (c) => { if (c.isGroup) { c.gdata.banned = false; saveGR(); } await c.say("✅ Bot reativado neste grupo."); } }),
  botoff: O({ run: async (c) => { G.botOff = true; saveG(); await c.say("🔴 Bot desligado (só o dono usa)."); } }),
  boton: O({ run: async (c) => { G.botOff = false; saveG(); await c.say("🟢 Bot ligado."); } }),
  autoread: flag("autoread", "autoread"), anticall: flag("anticall", "anticall"),
  antipv: O({ run: async (c) => { G.antipv = Math.min(3, Math.max(0, parseInt(c.args[0]) || 0)); saveG(); await c.say(`🔒 antipv: *${["desligado", "ignora tudo no PV", "avisa e ignora comandos", "bloqueia quem chamar"][G.antipv]}*`); } }),
  limitecaracteres: O({ run: async (c) => { G.maxChars = Math.max(0, parseInt(c.args[0]) || 0); saveG(); await c.say(`✅ Limite global: *${G.maxChars || "desligado"}* caracteres.`); } }),
  setbio: O({ needsArg: "texto", run: guard(async (c) => { await c.sock.updateProfileStatus(c.text); await c.say("✅ Bio atualizada."); }) }),
  statusbot: O({ run: async (c) => c.say(`*🤖 ${botName()}*\n\n• Online: ${dur(Date.now() - started)}\n• Dono: ${ownerNumber() || "—"} (+${G.owners.length})\n• VIPs: ${G.vip.length} • Bloqueados: ${G.blocked.length}\n• Grupos: ${Object.keys(GR).length} • Usuários: ${Object.keys(U).length}\n• Bot ${G.botOff ? "🔴 off" : "🟢 on"}`) }),
  zerar_rank: O({ group: true, run: async (c) => { c.gdata.counts = {}; saveGR(); await c.say("🧹 Ranking do grupo zerado."); } }),
  limpar_contador: O({ group: true, run: async (c) => { c.gdata.counts = {}; saveGR(); await c.say("🧹 Contador limpo."); } }),
  donogp: O({ group: true, run: async (c) => { const t = c.target(); if (!t) return c.say("Marque alguém."); addTo(c.gdata.leaders, num(t)); saveGR(); await c.say(`👑 @${num(t)} é líder do grupo.`, [t]); } }),
  rmdonogp: O({ group: true, run: async (c) => { const t = c.target(); if (!t) return c.say("Marque alguém."); c.gdata.leaders = c.gdata.leaders.filter((x) => x !== num(t)); saveGR(); await c.say("✅ Removido."); } }),
  donosgp: O({ group: true, run: async (c) => c.say(`*👑 LÍDERES*\n\n${c.gdata.leaders.map((n) => `• @${n}`).join("\n") || "Nenhum."}`, c.gdata.leaders.map((n) => `${n}@s.whatsapp.net`)) }),
  listanegrag: O({ run: async (c) => { const n = digits(c); if (!n) return c.say(`*🚫 LISTA NEGRA GLOBAL*\n\n${G.gblacklist.join("\n") || "Vazia."}`); addTo(G.gblacklist, n); await c.say(`🚫 ${n} na lista negra global.`); } }),
  tirardalistag: O({ run: async (c) => { delFrom("gblacklist", digits(c)); await c.say("✅ Removido."); } }),
  listagp: O({ run: guard(async (c) => { const all = await c.sock.groupFetchAllParticipating(); const g = Object.values(all); await c.say(`*📋 GRUPOS (${g.length})*\n\n${g.map((x) => `• ${x.subject}\n  ${x.id} (${x.participants.length})`).join("\n")}`); }) }),
  idgp: O({ group: true, run: async (c) => c.say(`🆔 ${c.from}`) }),
  entrar: O({ needsArg: "link", run: guard(async (c) => { const code = c.args[0].match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/)?.[1]; if (!code) return c.say("Link inválido."); await c.sock.groupAcceptInvite(code); await c.say("✅ Entrei no grupo."); }) }),
  add: O({ group: true, needsArg: "55xxx", run: guard(async (c) => { const n = digits(c); const r = await c.sock.groupParticipantsUpdate(c.from, [`${n}@s.whatsapp.net`], "add"); await c.say(`➕ Resultado: ${r?.[0]?.status || "enviado"}`); }) }),
  exit_gp: O({ group: true, run: async (c) => { await c.say("👋 Saindo do grupo..."); await c.sock.groupLeave(c.from); } }),
  sair: O({ group: true, run: async (c) => { await c.say("👋 Saindo do grupo..."); await c.sock.groupLeave(c.from); } }),
  bcgc: O({ needsArg: "texto", run: guard(async (c) => { const all = Object.values(await c.sock.groupFetchAllParticipating()); for (const g of all) { await c.sock.sendMessage(g.id, { text: `📢 *COMUNICADO*\n\n${c.text}` }).catch(() => {}); await new Promise((r) => setTimeout(r, 1500)); } await c.say(`✅ Enviado para ${all.length} grupos.`); }) }),
  transmitir: O({ needsArg: "texto", run: guard(async (c) => { const all = Object.values(await c.sock.groupFetchAllParticipating()); for (const g of all) { await c.sock.sendMessage(g.id, { text: c.text }).catch(() => {}); await new Promise((r) => setTimeout(r, 1500)); } await c.say(`✅ Enviado para ${all.length} grupos.`); }) }),
  reiniciar: O({ run: async (c) => { await c.say("♻️ Reiniciando... (se estiver sem gerenciador, rode *npm start* de novo)"); setTimeout(() => process.exit(0), 800); } }),
});
void groupMeta; void group; void user; void saveU;
