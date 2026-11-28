import { bundle } from "../../lib/ctx.js";
import { saveU, user } from "../../lib/state.js";
import { pick, strip } from "../../lib/text.js";

const WORDS = "amigo anjos areia aviao bravo brisa campo carro casas certo cheio claro comer corpo cores dados danca dente disco doces drama festa fogos folha forca forte gatos gente gosto grama greve igual jogos justo lanche lados leite letra livro longo magia mares massa mundo morro mulher noite novos obras ondas ouvir pagar pedra peixe perto pessoa plano praia prato preto prova quase queda rapaz reino risos rosto roupa salto samba sonho super tarde tempo terra tigre troca unidos vazio velho verde vidas vento vozes zebra animal brasil cidade festas feliz fruta ideia junto lugar medo nuvem pente praca preco reais sorte tinta turma vitoria".split(" ").filter((w) => w.length === 5);
const games = new Map();

function score(guess, target) {
  const res = Array(5).fill("⬛"), left = {};
  for (let i = 0; i < 5; i++) if (guess[i] === target[i]) res[i] = "🟩"; else left[target[i]] = (left[target[i]] || 0) + 1;
  for (let i = 0; i < 5; i++) if (res[i] === "⬛" && left[guess[i]] > 0) { res[i] = "🟨"; left[guess[i]]--; }
  return res.join("");
}
const board = (g) => g.rows.map((r) => `${r.s}  *${r.w.toUpperCase()}*`).join("\n");

export default bundle("vord", {
  vord: { group: true, rpg: true, run: async (c) => {
    const k = c.from, word = strip(c.args[0] || "");
    let g = games.get(k);
    if (!word) {
      if (g) return c.say(`*🔠 VORD* — ${g.rows.length}/6\n\n${board(g)}\n\nUse *${c.prefix}vord palavra* (5 letras).`);
      g = { target: pick(WORDS), rows: [] }; games.set(k, g);
      return c.say(`*🔠 VORD*\n\nAdivinhe a palavra de *5 letras* em 6 tentativas!\n🟩 letra certa no lugar • 🟨 existe em outro lugar • ⬛ não tem\n\nUse *${c.prefix}vord palavra*`);
    }
    if (!g) return c.say(`Nenhum jogo ativo. Use *${c.prefix}vord* para começar.`);
    if (!/^[a-z]{5}$/.test(word)) return c.say("A palavra precisa ter *5 letras* (sem acento ou número).");
    if (g.rows.some((r) => r.w === word)) return c.say("Essa palavra já foi tentada.");
    g.rows.push({ w: word, s: score(word, g.target) });
    if (word === g.target) { games.delete(k); const u = user(c.sender); u.gold += 70; u.pontos += 3; saveU(); return c.say(`${board(g)}\n\n🎉 @${c.senderNum} acertou: *${g.target.toUpperCase()}*! +70 💰`, [c.sender]); }
    if (g.rows.length >= 6) { games.delete(k); return c.say(`${board(g)}\n\n💀 Fim de jogo! Era *${g.target.toUpperCase()}*`); }
    await c.say(`${board(g)}\n\nTentativa ${g.rows.length}/6`);
  } },
});
