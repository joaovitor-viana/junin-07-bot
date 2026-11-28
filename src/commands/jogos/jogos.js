import { bundle } from "../../lib/ctx.js";
import { gameHooks } from "../../lib/hooks.js";
import { saveU, user, U } from "../../lib/state.js";
import { num, pick, rnd, strip, shuffle } from "../../lib/text.js";
import { VERDADES, DESAFIOS } from "../../data/textos.js";
import fs from "node:fs";
const J = (n) => JSON.parse(fs.readFileSync(new URL(`../../data/${n}.json`, import.meta.url), "utf8"));
const FORCA = J("forca"), JOGOS = J("jogos"), NUNCA = J("eununca");
const games = new Map(); // `${gid}:tipo` -> estado
const FRAMES = ["", " 🤡", " 🤡\n         |", " 🤡\n       /|", " 😟\n       /|\\", " 😢\n       /|\\\n        /"];
const reward = (jid, gold = 30, pts = 1) => { const u = user(jid); u.gold += gold; u.pontos += pts; saveU(); };

// ---------- forca ----------
const mask = (g) => [...g.word].map((ch) => (ch === " " ? "  " : g.hit.has(strip(ch)) ? ch.toUpperCase() : "_")).join(" ");
const forcaTxt = (g) => `*🎯 FORCA*${g.tema ? ` — tema: _${g.tema}_` : ""}\n${FRAMES[g.err]}\n\n${mask(g)}\n\n❌ Erros: ${g.err}/5 ${[...g.miss].join(" ")}\n💡 ${g.dica || ""}`;
// ---------- jogo da velha ----------
const board = (b) => [0, 3, 6].map((i) => b.slice(i, i + 3).map((x, k) => x || ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣"][i + k]).join("")).join("\n");
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const winner = (b) => LINES.some(([a, x, y]) => b[a] && b[a] === b[x] && b[a] === b[y]);

gameHooks.push(async (c, text) => {
  if (!c.isGroup) return false;
  const t = text.trim();
  const en = games.get(`${c.from}:enigma`);
  if (en && strip(t) === strip(en.r)) { games.delete(`${c.from}:enigma`); reward(c.sender, 60, 2); await c.say(`🧠 @${c.senderNum} acertou o enigma: *${en.r}*!\n+60 💰`, [c.sender]); return true; }
  const an = games.get(`${c.from}:anagrama`);
  if (an && strip(t) === strip(an.r)) { games.delete(`${c.from}:anagrama`); reward(c.sender, 40, 1); await c.say(`🔤 @${c.senderNum} acertou: *${an.r}*!\n+40 💰`, [c.sender]); return true; }
  const v = games.get(`${c.from}:velha`);
  if (v && /^[1-9]$/.test(t) && num(v.turn === 0 ? v.p[0] : v.p[1]) === c.senderNum) {
    const i = +t - 1;
    if (v.b[i]) { await c.say("Essa casa já está ocupada!"); return true; }
    v.b[i] = v.turn ? "⭕" : "❌"; 
    if (winner(v.b)) { games.delete(`${c.from}:velha`); reward(c.sender, 80, 3); await c.say(`${board(v.b)}\n\n🏆 @${c.senderNum} venceu! +80 💰`, [c.sender]); return true; }
    if (v.b.every(Boolean)) { games.delete(`${c.from}:velha`); await c.say(`${board(v.b)}\n\n🤝 Deu velha!`); return true; }
    v.turn ^= 1;
    await c.say(`${board(v.b)}\n\nVez de @${num(v.p[v.turn])} (${v.turn ? "⭕" : "❌"})`, [v.p[v.turn]]);
    return true;
  }
  return false;
});

const pending = new Map(); // `${gid}:${alvo}` -> { tipo, de, exp }
const propose = (c, tipo, alvo, txt) => { pending.set(`${c.from}:${num(alvo)}`, { tipo, de: c.sender, exp: Date.now() + 120000 }); return c.say(txt, [c.sender, alvo]); };

export default bundle("jogos", {
  forca: { group: true, rpg: true, run: async (c) => {
    if (games.has(`${c.from}:forca`)) return c.say(forcaTxt(games.get(`${c.from}:forca`)));
    const w = pick(FORCA);
    const g = { word: w.plvr, tema: w.tema, dica: w.dica, hit: new Set(), miss: new Set(), err: 0, solo: strip(c.args[0] || "") === "solo" ? c.senderNum : null };
    games.set(`${c.from}:forca`, g);
    await c.say(`${forcaTxt(g)}\n\nUse *${c.prefix}fc letra* ou *${c.prefix}fc palavra*.${g.solo ? "\n_(modo solo)_" : ""}`);
  } },
  fc: { group: true, needsArg: "<letra/palavra>", run: async (c) => {
    const g = games.get(`${c.from}:forca`);
    if (!g) return c.say(`Nenhuma forca ativa. Use *${c.prefix}forca*.`);
    if (g.solo && g.solo !== c.senderNum) return c.say("Esse jogo é solo de outra pessoa.");
    const guess = strip(c.text);
    if (guess.length > 1) {
      if (guess === strip(g.word)) { games.delete(`${c.from}:forca`); reward(c.sender, 50, 2); return c.say(`🎉 @${c.senderNum} acertou: *${g.word.toUpperCase()}*! +50 💰`, [c.sender]); }
      g.err++;
    } else if (g.hit.has(guess) || g.miss.has(guess)) return c.say("Letra já usada.");
    else if (strip(g.word).includes(guess)) g.hit.add(guess); else { g.miss.add(guess); g.err++; }
    if ([...g.word].every((ch) => ch === " " || g.hit.has(strip(ch)))) { games.delete(`${c.from}:forca`); reward(c.sender, 50, 2); return c.say(`🎉 @${c.senderNum} completou: *${g.word.toUpperCase()}*! +50 💰`, [c.sender]); }
    if (g.err >= 5) { games.delete(`${c.from}:forca`); return c.say(`${FRAMES[5]}\n\n💀 Perdeu! A palavra era *${g.word.toUpperCase()}*`); }
    await c.say(forcaTxt(g));
  } },
  rv_forca: { admin: true, group: true, run: async (c) => { const g = games.get(`${c.from}:forca`); if (!g) return c.say("Sem forca ativa."); games.delete(`${c.from}:forca`); await c.say(`A palavra era *${g.word.toUpperCase()}*`); } },
  enigma: { group: true, run: async (c) => { const e = pick(JOGOS.enigma); games.set(`${c.from}:enigma`, e); await c.say(`*🕵️ ${e.t}*\n\n${e.q}\n\n_Responda direto no chat!_`); } },
  revelar_enigma: { group: true, admin: true, run: async (c) => { const e = games.get(`${c.from}:enigma`); if (!e) return c.say("Sem enigma ativo."); games.delete(`${c.from}:enigma`); await c.say(`Resposta: *${e.r}*`); } },
  anagrama: { group: true, run: async (c) => {
    const a = pick(JOGOS.ana); games.set(`${c.from}:anagrama`, a);
    await c.say(`*🔤 ANAGRAMA*\n\nOrganize: *${shuffle([...a.r.toUpperCase()]).join(" ")}*\n💡 Dica: ${a.d}\n\n_Responda direto no chat!_`);
  } },
  revelar_anagrama: { group: true, admin: true, run: async (c) => { const a = games.get(`${c.from}:anagrama`); if (!a) return c.say("Sem anagrama ativo."); games.delete(`${c.from}:anagrama`); await c.say(`Resposta: *${a.r}*`); } },
  jogov: { group: true, needsArg: '"@"', run: async (c) => {
    const t = c.target(); if (!t || num(t) === c.senderNum) return c.say("Marque um oponente: *jogov @pessoa*");
    if (games.has(`${c.from}:velha`)) return c.say("Já existe um jogo da velha. Use *resetv*.");
    const g = { p: [c.sender, t], b: Array(9).fill(""), turn: 0 }; games.set(`${c.from}:velha`, g);
    await c.say(`*⭕❌ JOGO DA VELHA*\n\n${board(g.b)}\n\n@${c.senderNum} (❌) vs @${num(t)} (⭕)\nVez de @${c.senderNum}: envie um número de 1 a 9.`, g.p);
  } },
  resetv: { group: true, run: async (c) => { games.delete(`${c.from}:velha`); await c.say("🔄 Jogo da velha reiniciado."); } },
  resetvelha: { group: true, admin: true, run: async (c) => { games.delete(`${c.from}:velha`); await c.say("🔄 Jogo da velha reiniciado."); } },
  eununca: async (c) => c.say(`🙈 *EU NUNCA...*\n\n${pick(NUNCA)}`),
  verdade: async (c) => { const lv = ["leve", "medio", "pesado"].includes(strip(c.args[0] || "")) ? strip(c.args[0]) : "leve"; await c.say(`🧐 *VERDADE (${lv})*\n\n${pick(VERDADES[lv])}`); },
  desafio: async (c) => { const lv = ["leve", "medio", "pesado"].includes(strip(c.args[0] || "")) ? strip(c.args[0]) : "leve"; await c.say(`😈 *DESAFIO (${lv})*\n\n${pick(DESAFIOS[lv])}`); },
  // ----- casamento / família -----
  casar: { group: true, needsArg: '"@"', run: async (c) => {
    const t = c.target(); if (!t || num(t) === c.senderNum) return c.say("Marque quem você quer pedir em casamento.");
    if (c.user.spouse) return c.say("Você já é casado(a)! 😳"); if (user(t).spouse) return c.say("Essa pessoa já é casada.");
    await propose(c, "casar", t, `💍 @${c.senderNum} pediu @${num(t)} em casamento!\n@${num(t)}, responda *${c.prefix}aceitar* ou *${c.prefix}recusar* (2 min).`);
  } },
  adotar: { group: true, needsArg: '"@"', run: async (c) => {
    const t = c.target(); if (!t) return c.say("Marque quem quer adotar."); if (!c.user.family) return c.say("Crie uma família: *criar_familia nome*");
    await propose(c, "adotar", t, `👶 @${c.senderNum} quer adotar @${num(t)} na família *${c.user.family}*!\nResponda *${c.prefix}aceitar* ou *${c.prefix}recusar*.`);
  } },
  aceitar: { group: true, run: async (c) => {
    const k = `${c.from}:${c.senderNum}`, p = pending.get(k);
    if (!p || p.exp < Date.now()) return c.say("Nenhum pedido pendente para você.");
    pending.delete(k);
    if (p.tipo === "casar") { user(p.de).spouse = c.senderNum; c.user.spouse = num(p.de); saveU(); return c.say(`💒 @${num(p.de)} e @${c.senderNum} agora estão *casados*! 🎉`, [p.de, c.sender]); }
    c.user.family = user(p.de).family; saveU(); await c.say(`👨‍👩‍👧 @${c.senderNum} agora faz parte da família *${c.user.family}*!`, [c.sender]);
  } },
  recusar: { group: true, run: async (c) => { const k = `${c.from}:${c.senderNum}`; if (!pending.get(k)) return c.say("Nenhum pedido pendente."); pending.delete(k); await c.say("💔 Pedido recusado."); } },
  cancelar: { group: true, run: async (c) => { let n = 0; for (const [k, v] of pending) if (v.de === c.sender) { pending.delete(k); n++; } await c.say(n ? "🚫 Pedido cancelado." : "Você não tem pedidos."); } },
  divorciar: { group: true, run: async (c) => {
    const s = c.user.spouse; if (!s) return c.say("Você não é casado(a)."); delete user(s).spouse; delete c.user.spouse; saveU(); await c.say("💔 Divórcio concluído.");
  } },
  minhadupla: { group: true, run: async (c) => { const s = c.user.spouse; await c.say(s ? `💑 Você é casado(a) com @${s}.${c.user.family ? `\n👪 Família: ${c.user.family}` : ""}` : "Você está solteiro(a).", s ? [`${s}@s.whatsapp.net`] : []); } },
  criar_familia: { needsArg: '"nome"', run: async (c) => { if (c.user.family) return c.say("Você já tem família."); c.user.family = c.text.slice(0, 24); c.user.familyOwner = true; saveU(); await c.say(`👪 Família *${c.user.family}* criada!`); } },
  deserdar: { needsArg: '"@"', run: async (c) => { const t = c.target(); if (!c.user.familyOwner || !t) return c.say("Só o chefe da família pode, marcando alguém."); const u = user(t); if (u.family !== c.user.family) return c.say("Essa pessoa não é da sua família."); delete u.family; saveU(); await c.say("👋 Membro removido da família."); } },
  sair_familia: async (c) => { if (!c.user.family || c.user.familyOwner) return c.say("Você não está em uma família (ou é o chefe: use *deletar_familia*)."); delete c.user.family; saveU(); await c.say("👋 Você saiu da família."); },
  deletar_familia: async (c) => {
    if (!c.user.familyOwner) return c.say("Só o chefe pode apagar a família."); const f = c.user.family;
    for (const u of Object.values(U)) if (u.family === f) { delete u.family; delete u.familyOwner; }
    saveU(); await c.say(`🗑️ Família *${f}* apagada.`);
  },
});
void rnd;
