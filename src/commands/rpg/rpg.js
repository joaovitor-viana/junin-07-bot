import { bundle } from "../../lib/ctx.js";
import { saveU, U, user } from "../../lib/state.js";
import { fmtNum, num, pick, rnd } from "../../lib/text.js";

const ITENS = { picareta: [300, "⛏️ +ganho ao minerar"], escudo: [400, "🛡️ protege de roubos"], cachaca: [150, "🥃 +chance no cassino (1 uso)"], vingancagold: [500, "⚔️ recupera golds roubados"] };
const cd = (c, k, s) => { const w = (c.user.last[k] || 0) + s * 1000 - Date.now(); if (w > 0) { c.say(`⏳ Aguarde *${Math.ceil(w / 1000)}s*.`); return false; } c.user.last[k] = Date.now(); return true; };
const R = (def) => ({ rpg: true, ...def });
const amount = (s, max) => { const n = Math.floor(Number(String(s).replace(/\D/g, ""))); return n > 0 && n <= max ? n : 0; };

export default bundle("rpg", {
  gold: R({ run: async (c) => c.say(`💰 @${c.senderNum}, você tem *${fmtNum(c.user.gold)}* golds.`, [c.sender]) }),
  vergold: R({ run: async (c) => { const t = c.target() || c.sender; await c.say(`💰 @${num(t)} tem *${fmtNum(user(t).gold)}* golds.`, [t]); } }),
  doargold: R({ run: async (c) => {
    const t = c.target(); const n = amount(c.args.find((a) => /^\d+$/.test(a) && a.length < 9), c.user.gold);
    if (!t || !n || num(t) === c.senderNum) return c.say(`Uso: *${c.prefix}doargold @pessoa quantidade* (você tem ${c.user.gold}).`);
    c.user.gold -= n; user(t).gold += n; saveU(); await c.say(`🎁 @${c.senderNum} doou *${fmtNum(n)}* golds para @${num(t)}!`, [c.sender, t]);
  } }),
  minerar: R({ run: async (c) => {
    if (!cd(c, "minerar", 60)) return;
    const pick_ = c.user.items.picareta ? 2 : 1, ganho = (rnd(40) + 10) * pick_;
    c.user.gold += ganho; saveU();
    await c.say(`⛏️ Você minerou *${ganho}* golds!${c.user.items.picareta ? " (picareta 2x)" : ""}\nSaldo: ${fmtNum(c.user.gold)} 💰`);
  } }),
  roubar: R({ group: true, run: async (c) => {
    const t = c.target(); if (!t || num(t) === c.senderNum) return c.say("Marque quem quer roubar.");
    if (!cd(c, "roubar", 300)) return;
    const v = user(t);
    if (v.gold < 20) return c.say("😅 A vítima está quase sem golds.");
    if (v.items.escudo) { delete v.items.escudo; saveU(); return c.say(`🛡️ @${num(t)} tinha um *escudo*! Você falhou e o escudo quebrou.`, [t]); }
    if (rnd(100) < 45) { const n = Math.max(1, Math.floor(v.gold * (rnd(15) + 5) / 100)); v.gold -= n; c.user.gold += n; v.stolen = { by: c.senderNum, n }; saveU(); return c.say(`🥷 @${c.senderNum} roubou *${fmtNum(n)}* golds de @${num(t)}!`, [c.sender, t]); }
    const mult = Math.min(c.user.gold, rnd(30) + 10); c.user.gold -= mult; saveU(); await c.say(`🚓 Você foi pego(a) e pagou *${mult}* golds de multa!`);
  } }),
  vingar: R({ run: async (c) => {
    const s = c.user.stolen; if (!s) return c.say("Ninguém roubou você recentemente.");
    if (!c.user.items.vingancagold) return c.say(`Compre *${c.prefix}comprar vingancagold* primeiro.`);
    const th = user(s.by); const n = Math.min(s.n, th.gold); th.gold -= n; c.user.gold += n; c.user.items.vingancagold--; if (!c.user.items.vingancagold) delete c.user.items.vingancagold; delete c.user.stolen; saveU();
    await c.say(`⚔️ Vingança! Você recuperou *${fmtNum(n)}* golds de @${s.by}.`, [`${s.by}@s.whatsapp.net`]);
  } }),
  loja: R({ run: async (c) => c.say(`*🏪 LOJA*\n\n${Object.entries(ITENS).map(([k, [p, d]]) => `• *${k}* — ${p} 💰\n  ${d}`).join("\n")}\n\nUse *${c.prefix}comprar item*`) }),
  comprar: R({ needsArg: "<item>", run: async (c) => {
    const k = c.args[0].toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), it = ITENS[k];
    if (!it) return c.say("Item inválido. Veja a *loja*.");
    if (c.user.gold < it[0]) return c.say(`Faltam ${it[0] - c.user.gold} golds.`);
    c.user.gold -= it[0]; c.user.items[k] = (c.user.items[k] || 0) + 1; saveU(); await c.say(`✅ Você comprou *${k}*!`);
  } }),
  cassino: R({ needsArg: "<valor>", run: async (c) => {
    const n = amount(c.args[0], c.user.gold); if (!n) return c.say(`Aposte um valor até ${c.user.gold}: *${c.prefix}cassino 50*`);
    if (!cd(c, "cassino", 15)) return;
    const bonus = c.user.items.cachaca ? 10 : 0; if (bonus) { c.user.items.cachaca--; if (!c.user.items.cachaca) delete c.user.items.cachaca; }
    const sy = ["🍒", "🍋", "🔔", "💎", "7️⃣"], r = [pick(sy), pick(sy), pick(sy)], roll = rnd(100) - bonus;
    let res = "perdeu"; if (roll < 8) { res = "JACKPOT"; r[1] = r[2] = r[0]; } else if (roll < 38) res = "ganhou";
    c.user.gold += res === "JACKPOT" ? n * 4 : res === "ganhou" ? n : -n; saveU();
    await c.say(`🎰 | ${r.join(" | ")} |\n\n${res === "JACKPOT" ? `💎 *JACKPOT!* +${n * 4}` : res === "ganhou" ? `✅ Ganhou +${n}` : `❌ Perdeu -${n}`}\nSaldo: ${fmtNum(c.user.gold)} 💰`);
  } }),
  rankgold: R({ run: async (c) => {
    const top = Object.entries(U).sort((a, b) => b[1].gold - a[1].gold).slice(0, 10);
    await c.say(`*🏆 MAIS RICOS*\n\n${top.map(([n, u], i) => `${i + 1}. @${n} — ${fmtNum(u.gold)} 💰`).join("\n")}`, top.map(([n]) => `${n}@s.whatsapp.net`));
  } }),
  embebedar: R({ group: true, run: async (c) => {
    const t = c.target(); if (!t) return c.say("Marque quem quer embebedar."); if (!cd(c, "embebedar", 120)) return;
    if (c.user.gold < 30) return c.say("Você precisa de 30 golds."); c.user.gold -= 30; saveU();
    await c.say(`🍻 @${c.senderNum} embebedou @${num(t)}! Ele(a) agora está ${rnd(100)}% bêbado(a).`, [c.sender, t]);
  } }),
  quiz: R({ run: async (c) => {
    const q = globalThis.__quiz?.get(c.senderNum);
    if (c.args[0] && q) {
      globalThis.__quiz.delete(c.senderNum);
      if (q.exp < Date.now()) return c.say("⌛ Tempo esgotado.");
      if (Number(c.args[0]) !== q.ans) return c.say(`❌ Errou! Era *${q.ans}*.`);
      c.user.gold += 25; saveU(); return c.say("✅ Acertou! +25 💰");
    }
    if (!cd(c, "quiz", 20)) return;
    const a = rnd(50) + 1, b = rnd(50) + 1, ans = a + b; globalThis.__quiz ||= new Map(); globalThis.__quiz.set(c.senderNum, { ans, exp: Date.now() + 15000 });
    await c.say(`🧮 Quanto é *${a} + ${b}*? Responda com *${c.prefix}quiz ${ans}*… (15s)`);
  } }),
  sorteiogold: R({ admin: true, group: true, needsArg: '"quantidade"', run: async (c) => {
    const n = parseInt(c.args[0]); if (!(n > 0)) return c.say("Informe uma quantidade.");
    const m = await c.meta(), w = pick(m.participants).id; user(w).gold += n; saveU(); await c.say(`🎉 @${num(w)} ganhou *${fmtNum(n)}* golds no sorteio!`, [w]);
  } }),
  zerar_rankgold: { owner: true, run: async (c) => { for (const u of Object.values(U)) u.gold = 0; saveU(); await c.say("🧹 Golds zerados."); } },
  addgold: { owner: true, run: async (c) => { const t = c.target() || c.sender, n = parseInt(c.args.find((a) => /^-?\d+$/.test(a) && a.length < 9) || ""); if (!n) return c.say("Uso: *addgold @user 100*"); user(t).gold += n; saveU(); await c.say(`✅ ${n > 0 ? "+" : ""}${n} golds para @${num(t)}`, [t]); } },
  rmgold: { owner: true, run: async (c) => { const t = c.target(), n = parseInt(c.args.find((a) => /^\d+$/.test(a) && a.length < 9) || ""); if (!t || !n) return c.say("Uso: *rmgold @user 100*"); const u = user(t); u.gold = Math.max(0, u.gold - n); saveU(); await c.say(`✅ -${n} golds de @${num(t)}`, [t]); } },
});
