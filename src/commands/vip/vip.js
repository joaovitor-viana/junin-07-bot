import { bundle } from "../../lib/ctx.js";
import { bget, jget, tget } from "../../lib/net.js";
import { bioOf, profilePic } from "../../lib/people.js";
import { num, rnd } from "../../lib/text.js";

const guard = (fn) => async (c) => { try { await fn(c); } catch (e) { await c.say(`❌ Falha: ${String(e.message).slice(0, 150)}`); } };
const V = (def) => ({ vip: true, ...def });
function cpf() {
  const n = Array.from({ length: 9 }, () => rnd(10));
  for (let t = 9; t < 11; t++) { let s = 0; for (let i = 0; i < t; i++) s += n[i] * (t + 1 - i); n.push((s * 10) % 11 % 10); }
  return n.join("").replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}
export default bundle("vip", {
  cep: V({ needsArg: "cep", run: guard(async (c) => {
    const r = await jget(`https://viacep.com.br/ws/${c.args[0].replace(/\D/g, "")}/json/`);
    if (r.erro) return c.say("❌ CEP não encontrado.");
    await c.say(`*📮 CEP ${r.cep}*\n\n• ${r.logradouro}\n• ${r.bairro}\n• ${r.localidade}/${r.uf}\n• DDD ${r.ddd}`);
  }) }),
  ip: V({ needsArg: "ip", run: guard(async (c) => {
    const r = await jget(`https://ipwho.is/${encodeURIComponent(c.args[0])}`);
    if (!r.success) return c.say("❌ IP inválido.");
    await c.say(`*🌐 ${r.ip}*\n\n• ${r.city}, ${r.region} — ${r.country}\n• Provedor: ${r.connection?.isp || "?"}\n• Fuso: ${r.timezone?.id}`);
  }) }),
  ddd: V({ needsArg: "ddd", run: guard(async (c) => {
    const r = await jget(`https://brasilapi.com.br/api/ddd/v1/${c.args[0].replace(/\D/g, "")}`);
    await c.say(`*📞 DDD ${c.args[0]}* — ${r.state}\n\n${r.cities.slice(0, 40).join(", ")}${r.cities.length > 40 ? "…" : ""}`);
  }) }),
  encurtalink: V({ needsArg: "url", run: guard(async (c) => { await c.say(`🔗 ${(await tget(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(c.args[0])}`)).trim()}`); }) }),
  gerarcpf: V({ run: async (c) => c.say(`🧾 CPF de teste (válido só no formato): *${cpf()}*`) }),
  getperfil: V({ run: guard(async (c) => { const t = c.target() || c.sender, p = await profilePic(c.sock, t); await (p ? c.send({ image: p, caption: `📷 @${num(t)}`, mentions: [t] }) : c.say("❌ Foto privada ou inexistente.")); }) }),
  getbio: V({ run: guard(async (c) => { const t = c.target() || c.sender; await c.say(`📝 Bio de @${num(t)}:\n${(await bioOf(c.sock, t)) || "—"}`, [t]); }) }),
});
void bget;
