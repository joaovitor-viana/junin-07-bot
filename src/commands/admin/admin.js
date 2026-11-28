import { bundle, canonical, dropMeta, phoneOf, findPart } from "../../lib/ctx.js";
import { addAdv } from "../../lib/hooks.js";
import { saveGR, user, saveU } from "../../lib/state.js";
import { num, onOff, pick, shuffle, strip, hhmm, parseDuration } from "../../lib/text.js";
import { downloadMedia } from "../../lib/ctx.js";
import { botName } from "../../lib/menus.js";

const A = (def) => ({ admin: true, group: true, ...def });
const AB = (def) => ({ admin: true, group: true, botAdmin: true, ...def });
const need = (c) => { const t = c.target(); if (!t) c.say(`Marque alguém ou responda a mensagem: *${c.prefix}${c.command} @pessoa*`); return t; };
const guard = (fn) => async (c) => { try { await fn(c); } catch (e) { await c.say(`❌ Falha: ${String(e.message).slice(0, 150)}`); } };

const TOGGLES = ["antilink", "advlink", "antilinkgp", "advlinkgp", "antibots", "antimarcar", "advflood", "autosticker", "antifake", "anti_notas", "anticontato", "antiloc", "antipalavra", "so_adm", "antiimg", "antivideo", "antiaudio", "antidoc", "antisticker", "anticatalogo", "autoban", "x9viewonce", "x9adm", "simih", "modorpg", "modogamer", "autoresposta", "autodl"];
const defs = {};
for (const k of TOGGLES) {
  defs[k] = A({ run: async (c) => {
    const cur = c.gdata.anti[k] ?? (k === "modorpg" || k === "modogamer");
    const v = onOff(c.args[0], cur); c.gdata.anti[k] = v; saveGR();
    await c.say(`${v ? "✅" : "❌"} *${k}* ${v ? "ativado" : "desativado"}.`);
  } });
}
const welcome = (field, key) => A({ run: async (c) => { const v = onOff(c.args[0], c.gdata.welcome[field]); c.gdata.welcome[field] = v; saveGR(); await c.say(`${v ? "✅" : "❌"} *${key}* ${v ? "ativado" : "desativado"}.`); } });
const setPic = (field) => A({ run: guard(async (c) => {
  const m = c.media(["image"]); if (!m) return c.say("Envie/marque uma *imagem*.");
  c.gdata.welcome[field] = (await downloadMedia(m)).toString("base64"); saveGR(); await c.say("✅ Imagem salva.");
}) });
const listFn = (key, label) => ({ add: async (c, n) => { if (c.gdata[key].includes(n)) return false; c.gdata[key].push(n); saveGR(); return true; }, label });
void listFn;
const numArg = (c) => (c.target() ? null : c.args[0]?.replace(/\D/g, "")) || num(c.target());
const list = (key, add, title) => A({ run: async (c) => {
  const t = c.target(), n = t ? num(t) : (c.args[0] || "").replace(/\D/g, "");
  if (!n) return c.say(`Uso: *${c.prefix}${c.command} 55xxxxxxxxxxx* (ou marque alguém).`);
  const g = c.gdata[key], i = g.indexOf(n);
  if (add) { if (i < 0) g.push(n); } else if (i >= 0) g.splice(i, 1);
  saveGR(); await c.say(`✅ ${add ? "Adicionado à" : "Removido da"} *${title}*: ${n}`);
  if (add && key === "blacklist") { const m = await c.meta(), p = findPart(m, [`${n}@s.whatsapp.net`]); if (p && await c.isBotAdmin()) await c.sock.groupParticipantsUpdate(c.from, [p.id], "remove").catch(() => {}); }
} });
void numArg;

Object.assign(defs, {
  bemvindo: welcome("on", "bemvindo"), bemvindo2: welcome("leaveOn", "bemvindo2 (saída)"),
  legendabv: A({ needsArg: "texto (#nome# #grupo#)", run: async (c) => { c.gdata.welcome.text = c.text; saveGR(); await c.say("✅ Mensagem de boas-vindas salva."); } }),
  legendasaiu: A({ needsArg: "texto (#nome# #grupo#)", run: async (c) => { c.gdata.welcome.leaveText = c.text; saveGR(); await c.say("✅ Mensagem de saída salva."); } }),
  fundo_bemvindo: setPic("img"), fundo_saiu: setPic("leaveImg"),
  ban: AB({ run: guard(async (c) => { const t = need(c); if (!t) return; const id = await canonical(c.sock, c.from, t); await c.sock.groupParticipantsUpdate(c.from, [id], "remove"); await c.say(`🚫 @${num(t)} removido.`, [t]); }) }),
  promover: AB({ run: guard(async (c) => { const t = need(c); if (!t) return; await c.sock.groupParticipantsUpdate(c.from, [await canonical(c.sock, c.from, t)], "promote"); dropMeta(c.from); await c.say(`⬆️ @${num(t)} agora é *admin*.`, [t]); }) }),
  rebaixar: AB({ run: guard(async (c) => { const t = need(c); if (!t) return; await c.sock.groupParticipantsUpdate(c.from, [await canonical(c.sock, c.from, t)], "demote"); dropMeta(c.from); await c.say(`⬇️ @${num(t)} deixou de ser admin.`, [t]); }) }),
  adverter: A({ run: async (c) => { const t = need(c); if (t) await addAdv(c, t, c.args.filter((a) => !a.startsWith("@")).join(" ") || "decisão da administração"); } }),
  rm_adv: A({ run: async (c) => { const t = need(c); if (!t) return; const k = num(t); if (c.gdata.advs[k] > 0) c.gdata.advs[k]--; if (!c.gdata.advs[k]) delete c.gdata.advs[k]; saveGR(); await c.say(`✅ Advertência removida de @${k}.`, [t]); } }),
  ver_adv: A({ run: async (c) => { const t = c.target() || c.sender; await c.say(`⚠️ @${num(t)} tem *${c.gdata.advs[num(t)] || 0}/3* advertências.`, [t]); } }),
  lista_adv: A({ run: async (c) => { const e = Object.entries(c.gdata.advs); await c.say(`*⚠️ ADVERTÊNCIAS*\n\n${e.map(([n, v]) => `• @${n}: ${v}/3`).join("\n") || "Ninguém advertido."}`, e.map(([n]) => `${n}@s.whatsapp.net`)); } }),
  limpar_adv: A({ run: async (c) => { c.gdata.advs = {}; saveGR(); await c.say("🧹 Advertências zeradas."); } }),
  aceitar_todos: AB({ run: guard(async (c) => {
    const reqs = await c.sock.groupRequestParticipantsList(c.from);
    if (!reqs?.length) return c.say("Não há solicitações pendentes.");
    await c.sock.groupRequestParticipantsUpdate(c.from, reqs.map((r) => r.jid), "approve"); await c.say(`✅ ${reqs.length} solicitação(ões) aceita(s).`);
  }) }),
  ausente: A({ run: async (c) => { c.user.afk = { text: c.text, at: Date.now() }; saveU(); await c.say("💤 Ausência registrada."); } }),
  ativo: A({ run: async (c) => { c.user.afk = null; saveU(); await c.say("👋 Bem-vindo(a) de volta!"); } }),
  anotar: A({ needsArg: "texto", run: async (c) => { c.gdata.notes.push(c.text); saveGR(); await c.say(`📝 Anotação *#${c.gdata.notes.length}* salva.`); } }),
  anotacoes: A({ run: async (c) => c.say(`*📝 ANOTAÇÕES*\n\n${c.gdata.notes.map((n, i) => `${i + 1}. ${n}`).join("\n") || "Nenhuma."}`) }),
  rmnota: A({ needsArg: "nº", run: async (c) => { const i = parseInt(c.args[0]) - 1; if (!c.gdata.notes[i]) return c.say("Nota inexistente."); c.gdata.notes.splice(i, 1); saveGR(); await c.say("🗑️ Removida."); } }),
  mute: AB({ run: async (c) => { const t = need(c); if (!t) return; const n = num(t); if (!c.gdata.mutes.includes(n)) c.gdata.mutes.push(n); saveGR(); await c.say(`🔇 @${n} foi *mutado* (mensagens serão apagadas).`, [t]); } }),
  desmute: A({ run: async (c) => { const t = need(c); if (!t) return; c.gdata.mutes = c.gdata.mutes.filter((x) => x !== num(t)); saveGR(); await c.say(`🔊 @${num(t)} desmutado.`, [t]); } }),
  prefixos: async (c) => c.say(`🔣 Prefixo atual: *${c.prefix}*`),
  add_palavra: A({ needsArg: "palavra", run: async (c) => { c.gdata.badwords.push(strip(c.text)); saveGR(); await c.say("✅ Palavra proibida adicionada (ative *antipalavra*)."); } }),
  rm_palavra: A({ needsArg: "palavra", run: async (c) => { c.gdata.badwords = c.gdata.badwords.filter((w) => w !== strip(c.text)); saveGR(); await c.say("🗑️ Removida."); } }),
  listanegra: list("blacklist", true, "lista negra"), tirardalista: list("blacklist", false, "lista negra"),
  listabranca: A({ run: async (c) => { if (!c.args[0] || c.args[0] === "list") return c.say(`*✅ LISTA BRANCA*\n\n${c.gdata.whitelist.join("\n") || "Vazia."}`); return list("whitelist", true, "lista branca").run(c); } }),
  rmlistabranca: list("whitelist", false, "lista branca"),
  revelar: A({ run: guard(async (c) => {
    const m = c.media(["image", "video", "audio"]); if (!m) return c.say("Marque uma mídia de *visualização única*.");
    await c.send({ [m.kind]: await downloadMedia(m), caption: "👁️ Revelado" });
  }) }),
  sh_num: A({ needsArg: '"5521"', run: async (c) => {
    const m = await c.meta(), l = m.participants.filter((p) => phoneOf(p).startsWith(c.args[0]));
    await c.say(`🔎 *${l.length}* membro(s) com *${c.args[0]}*:\n${l.map((p) => `• @${num(p.id)}`).join("\n")}`, l.map((p) => p.id));
  } }),
  linkgp: AB({ run: guard(async (c) => c.say(`🔗 https://chat.whatsapp.com/${await c.sock.groupInviteCode(c.from)}`)) }),
  resetlink: AB({ run: guard(async (c) => { await c.sock.groupRevokeInvite(c.from); await c.say("🔄 Link redefinido. Use *linkgp*."); }) }),
  sorteio: A({ run: async (c) => { const m = await c.meta(), w = pick(m.participants).id; await c.say(`🎉 *SORTEIO*\n\nO vencedor é @${num(w)}!`, [w]); } }),
  sortear: A({ needsArg: "opções separadas por /", run: async (c) => { const o = c.text.split("/").map((x) => x.trim()).filter(Boolean); await c.say(`🎲 Sorteado: *${pick(o)}*`); } }),
  totag: A({ run: async (c) => { const m = await c.meta(); await c.sock.sendMessage(c.from, { text: c.text || c.quoted?.message?.conversation || "📢", mentions: m.participants.map((p) => p.id) }); } }),
  hidetag: A({ run: async (c) => { const m = await c.meta(); await c.sock.sendMessage(c.from, { text: c.text || "📢", mentions: m.participants.map((p) => p.id) }); } }),
  marcar: A({ run: async (c) => { const m = await c.meta(); await c.say(`*📢 ${c.text || "ATENÇÃO"}*\n\n${m.participants.map((p) => `• @${num(p.id)}`).join("\n")}`, m.participants.map((p) => p.id)); } }),
  marcar2: A({ run: async (c) => { const m = await c.meta(); await c.say(`📢 ${c.text || ""}\n${m.participants.map((p) => `@${num(p.id)}`).join(" ")}`, m.participants.map((p) => p.id)); } }),
  atividades: A({ run: async (c) => {
    const m = await c.meta(), e = Object.values(c.gdata.counts), tot = e.reduce((s, x) => s + x.n, 0);
    await c.say(`*📊 ATIVIDADES*\n\n👥 Membros: ${m.participants.length}\n🗣️ Já falaram: ${e.length}\n💬 Mensagens: ${tot}\n😴 Nunca falaram: ${m.participants.length - e.length}`);
  } }),
  msgadm: A({ needsArg: "texto", run: async (c) => { const m = await c.meta(), a = m.participants.filter((p) => p.admin); await c.say(`🚨 *Aviso aos admins* de @${c.senderNum}:\n${c.text}\n\n${a.map((p) => `@${num(p.id)}`).join(" ")}`, [c.sender, ...a.map((p) => p.id)]); } }),
  regras: { group: true, run: async (c) => c.say(c.gdata.rules ? `*📜 REGRAS*\n\n${c.gdata.rules}` : `Sem regras definidas. Admins: *${c.prefix}setregras texto*`) },
  setregras: A({ needsArg: "texto", run: async (c) => { c.gdata.rules = c.text; saveGR(); await c.say("✅ Regras salvas."); } }),
  banghost: AB({ run: guard(async (c) => {
    const m = await c.meta(), g = m.participants.filter((p) => !p.admin && !(c.gdata.counts[num(p.id)] || c.gdata.counts[phoneOf(p)]));
    if (c.args[0] !== "confirmar") return c.say(`👻 *${g.length}* membros sem nenhuma mensagem registrada.\n⚠️ O bot só conta desde que entrou. Para remover: *${c.prefix}banghost confirmar*`);
    for (const p of g) await c.sock.groupParticipantsUpdate(c.from, [p.id], "remove").catch(() => {});
    await c.say(`🧹 ${g.length} removido(s).`);
  }) }),
  banfake: AB({ run: guard(async (c) => {
    const m = await c.meta(), g = m.participants.filter((p) => !p.admin && !phoneOf(p).startsWith("55") && /^\d{8,}$/.test(phoneOf(p)));
    if (c.args[0] !== "confirmar") return c.say(`🌍 *${g.length}* números estrangeiros.\nPara remover: *${c.prefix}banfake confirmar*`);
    for (const p of g) await c.sock.groupParticipantsUpdate(c.from, [p.id], "remove").catch(() => {});
    await c.say(`🧹 ${g.length} removido(s).`);
  }) }),
  gp: AB({ needsArg: "a/f", run: guard(async (c) => {
    const a = strip(c.args[0]);
    if (a === "f") { await c.sock.groupSettingUpdate(c.from, "announcement"); return c.say("🔒 Grupo *fechado*."); }
    if (a === "a") { await c.sock.groupSettingUpdate(c.from, "not_announcement"); return c.say("🔓 Grupo *aberto*."); }
    await c.say("Use *gp a* (abrir) ou *gp f* (fechar).");
  }) }),
  tempocmd: A({ needsArg: "segundos", run: async (c) => { c.gdata.cooldown = Math.max(0, parseInt(c.args[0]) || 0); saveGR(); await c.say(`⏱️ Intervalo entre comandos: *${c.gdata.cooldown}s* (admins isentos).`); } }),
  limitcmd: A({ run: async (c) => { c.gdata.cooldown = c.gdata.cooldown ? 0 : 5; saveGR(); await c.say(c.gdata.cooldown ? "⏱️ Limite de comandos: 5s." : "⏱️ Limite desligado."); } }),
  opengp: A({ needsArg: '"06:00"', run: async (c) => { if (!/^\d\d:\d\d$/.test(c.args[0])) return c.say("Formato HH:MM (ex.: 06:00)."); c.gdata.openAt = c.args[0]; saveGR(); await c.say(`⏰ O grupo abrirá todo dia às *${c.args[0]}*.`); } }),
  closegp: A({ needsArg: '"22:00"', run: async (c) => { if (!/^\d\d:\d\d$/.test(c.args[0])) return c.say("Formato HH:MM (ex.: 22:00)."); c.gdata.closeAt = c.args[0]; saveGR(); await c.say(`⏰ O grupo fechará todo dia às *${c.args[0]}*.`); } }),
  "time-status": A({ run: async (c) => c.say(`⏰ Abre: *${c.gdata.openAt || "—"}* • Fecha: *${c.gdata.closeAt || "—"}* • Agora: ${hhmm()}`) }),
  rm_opengp: A({ run: async (c) => { c.gdata.openAt = c.gdata.closeAt = ""; saveGR(); await c.say("🗑️ Horários removidos."); } }),
  descgp: AB({ needsArg: "texto", run: guard(async (c) => { await c.sock.groupUpdateDescription(c.from, c.text); await c.say("✅ Descrição atualizada."); }) }),
  nomegp: AB({ needsArg: "nome", run: guard(async (c) => { await c.sock.groupUpdateSubject(c.from, c.text); await c.say("✅ Nome atualizado."); }) }),
  fotogp: AB({ run: guard(async (c) => { const m = c.media(["image"]); if (!m) return c.say("Marque uma *imagem*."); await c.sock.updateProfilePicture(c.from, await downloadMedia(m)); await c.say("✅ Foto atualizada."); }) }),
  gpinfo: A({ run: async (c) => { const m = await c.meta(); await c.say(`*ℹ️ ${m.subject}*\n\n👥 Membros: ${m.participants.length}\n👑 Admins: ${m.participants.filter((p) => p.admin).length}\n📝 ${m.desc || "Sem descrição"}\n🆔 ${m.id}`); } }),
  statusgp: A({ run: async (c) => {
    const on = Object.entries(c.gdata.anti).filter(([, v]) => v).map(([k]) => k);
    await c.say(`*⚙️ STATUS DO GRUPO*\n\n✅ Ativos: ${on.join(", ") || "nenhum"}\n👋 Boas-vindas: ${c.gdata.welcome.on ? "sim" : "não"} • Saída: ${c.gdata.welcome.leaveOn ? "sim" : "não"}\n⏱️ Intervalo: ${c.gdata.cooldown}s\n🔇 Mutados: ${c.gdata.mutes.length} • 🚫 Lista negra: ${c.gdata.blacklist.length}`);
  } }),
  limitexto: A({ needsArg: "<nº>", run: async (c) => { c.gdata.anti.limitexto = Math.max(0, parseInt(c.args[0]) || 0); saveGR(); await c.say(`✅ Limite de texto: *${c.gdata.anti.limitexto || "desligado"}*.`); } }),
  addcmdadm: A({ needsArg: "comando", run: async (c) => { const k = c.args[0].replace(c.prefix, "").toLowerCase(); if (!c.gdata.admOnlyCmds.includes(k)) c.gdata.admOnlyCmds.push(k); saveGR(); await c.say(`🔐 *${k}* agora é só para admins.`); } }),
  delcmdadm: A({ needsArg: "comando", run: async (c) => { const k = c.args[0].replace(c.prefix, "").toLowerCase(); c.gdata.admOnlyCmds = c.gdata.admOnlyCmds.filter((x) => x !== k); saveGR(); await c.say(`🔓 *${k}* liberado.`); } }),
  listacmdadm: A({ run: async (c) => c.say(`*🔐 COMANDOS SÓ-ADM*\n\n${c.gdata.admOnlyCmds.join(", ") || "Nenhum."}`) }),
  add_parceria: A({ run: async (c) => {
    const t = need(c); if (!t) return; const lim = parseInt(c.args.find((a) => /^\d{1,3}$/.test(a)) || "1");
    c.gdata.parceria[num(t)] = { limit: lim, used: 0, day: "" }; saveGR(); await c.say(`🤝 @${num(t)} pode divulgar *${lim}* link(s) por dia.`, [t]);
  } }),
  rm_parceria: A({ run: async (c) => { const t = need(c); if (!t) return; delete c.gdata.parceria[num(t)]; saveGR(); await c.say("🗑️ Parceria removida."); } }),
  addresposta: A({ needsArg: "gatilho|resposta", run: async (c) => {
    const [k, ...r] = c.text.split("|"); if (!k || !r.length) return c.say("Uso: *addresposta oi|Olá!*");
    c.gdata.autoresp[strip(k.trim())] = r.join("|").trim(); saveGR(); await c.say("✅ Resposta adicionada (ative *autoresposta*).");
  } }),
  delresposta: A({ needsArg: "gatilho", run: async (c) => { delete c.gdata.autoresp[strip(c.text)]; saveGR(); await c.say("🗑️ Removida."); } }),
  listaresposta: A({ run: async (c) => c.say(`*💬 AUTORRESPOSTAS*\n\n${Object.entries(c.gdata.autoresp).map(([k, v]) => `• ${k} → ${v}`).join("\n") || "Nenhuma."}`) }),
});
export default bundle("admin", defs);
void shuffle; void user; void parseDuration; void botName;
