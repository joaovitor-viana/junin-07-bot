import { bundle, phoneOf } from "../../lib/ctx.js";
import { num, pick, pct, rnd, shuffle } from "../../lib/text.js";

const METERS = { linda: "😍 de beleza", lindo: "😎 de beleza", gay: "🏳️‍🌈 gay", hetero: "🧍 hétero", lesbica: "🏳️‍🌈 lésbica", gado: "🐂 gado", feio: "😬 de feiura", corno: "🦌 corno", vesgo: "👀 vesgo", bebado: "🍻 bêbado", gostoso: "🔥 gostoso", gostosa: "🔥 gostosa", golpista: "🕵️ golpista" };
const RANKS = { ranklinda: ["linda", "😍 MAIS LINDAS"], ranklindo: ["lindo", "😎 MAIS LINDOS"], rankbebado: ["bebado", "🍻 MAIS BÊBADOS"], rankgay: ["gay", "🏳️‍🌈 RANK GAY"], rankcorno: ["corno", "🦌 RANK CORNOS"], rankotaku: [null, "🎌 MAIS OTAKUS"], rankpobre: [null, "💸 MAIS POBRES"], rankrico: [null, "🤑 MAIS RICOS"], rankfeio: ["feio", "😬 MAIS FEIOS"], rankgostosa: ["gostosa", "🔥 MAIS GOSTOSAS"], rankgostoso: ["gostoso", "🔥 MAIS GOSTOSOS"], rankgado: ["gado", "🐂 MAIS GADOS"] };
const ACOES = { tapa: ["deu um tapa em", "👋"], beijo: ["beijou", "😘"], louca: ["mandou lavar a louça:", "🍽️"], carinho: ["fez carinho em", "🥰"], abraco: ["abraçou", "🤗"], matar: ["matou (de brincadeira) o(a)", "🔪"], chute: ["chutou", "🦵"] };
const TRACOS = ["Criativo(a)", "Leal", "Engraçado(a)", "Teimoso(a)", "Carismático(a)", "Dorminhoco(a)", "Curioso(a)", "Gente boa", "Preguiçoso(a)", "Dramático(a)", "Corajoso(a)", "Nerd", "Sonhador(a)", "Ansioso(a)"];

const defs = {};
for (const [k, label] of Object.entries(METERS)) {
  defs[k] = async (c) => { const t = c.target() || c.sender; await c.say(`@${num(t)} é *${pct()}%* ${label}`, [t]); };
}
for (const [k, [verb, em]] of Object.entries(ACOES)) {
  defs[k] = async (c) => {
    const t = c.target(); if (!t) return c.say(`Marque alguém: *${c.prefix}${k} @pessoa*`);
    await c.say(`${em} @${c.senderNum} ${verb} @${num(t)}`, [c.sender, t]);
  };
}
for (const [k, [m, title]] of Object.entries(RANKS)) {
  defs[k] = { group: true, run: async (c) => {
    const meta = await c.meta(), top = shuffle(meta.participants).slice(0, 5).map((p) => ({ id: p.id, v: pct() })).sort((a, b) => b.v - a.v);
    await c.say(`*${title}*\n\n${top.map((r, i) => `${["🥇", "🥈", "🥉", "4️⃣", "5️⃣"][i]} @${num(r.id)} — ${r.v}%`).join("\n")}`, top.map((r) => r.id));
    void m;
  } };
}
Object.assign(defs, {
  personalidade: async (c) => { const t = c.target() || c.sender; await c.say(`🧬 *Personalidade de @${num(t)}*\n\n${shuffle(TRACOS).slice(0, 4).map((x) => `• ${x}: ${pct()}%`).join("\n")}`, [t]); },
  casal: { group: true, run: async (c) => { const m = shuffle((await c.meta()).participants).slice(0, 2); await c.say(`💘 *CASAL DO MOMENTO*\n\n@${num(m[0].id)} ❤️ @${num(m[1].id)}\nCompatibilidade: *${pct()}%*`, m.map((p) => p.id)); } },
  shipo: { group: true, run: async (c) => {
    const ms = c.mentioned.length >= 2 ? c.mentioned.slice(0, 2) : shuffle((await c.meta()).participants).slice(0, 2).map((p) => p.id);
    await c.say(`💞 *SHIP*\n\n@${num(ms[0])} + @${num(ms[1])} = *${pct()}%* de chance!`, ms);
  } },
  chance: { needsArg: '"algo"', run: async (c) => c.say(`🔮 Chance de *${c.text}*: *${pct()}%*`) },
  pontos: async (c) => c.say(`🏅 @${c.senderNum} tem *${c.user.pontos}* pontos.`, [c.sender]),
  checkpts: async (c) => { const t = c.target() || c.sender; const { user } = await import("../../lib/state.js"); await c.say(`🏅 @${num(t)} tem *${user(t).pontos}* pontos.`, [t]); },
  rankpts: { group: true, run: async (c) => {
    const { U } = await import("../../lib/state.js"), meta = await c.meta();
    const rows = meta.participants.map((p) => ({ id: p.id, v: U[num(p.id)]?.pontos || U[phoneOf(p)]?.pontos || 0 })).sort((a, b) => b.v - a.v).slice(0, 10);
    await c.say(`*🏅 RANK DE PONTOS*\n\n${rows.map((r, i) => `${i + 1}. @${num(r.id)} — ${r.v}`).join("\n")}`, rows.map((r) => r.id));
  } },
});
export default bundle("brincadeiras", defs);
void pick; void rnd;
