import { bundle } from "../../lib/ctx.js";
import { jget } from "../../lib/net.js";
import { jikan } from "../../lib/web.js";

const CHARS = {
  yuno: "Yuno Gasai", daki: "Daki", aqua: "Aqua KonoSuba", aizen: "Sousuke Aizen", goku: "Son Goku", nezuko: "Nezuko Kamado", makima: "Makima",
  kaguya: "Kaguya Shinomiya", nagatoro: "Hayase Nagatoro", sakura: "Sakura Haruno", itsuki: "Itsuki Nakano", chizuru: "Chizuru Mizuhara",
  hinata: "Hinata Hyuga", akame: "Akame", komi: "Shouko Komi", esdeath: "Esdeath", muzan: "Muzan Kibutsuji", gojo: "Satoru Gojo",
  mitsuri: "Mitsuri Kanroji", yoruichi: "Yoruichi Shihouin", rukia: "Rukia Kuchiki", fubuki: "Fubuki One Punch Man", anya: "Anya Forger", yuta: "Yuta Okkotsu",
};
const WAIFU = ["waifu", "neko", "megumin", "shinobu"];
const wrap = (fn) => async (c) => { try { await fn(c); } catch (e) { await c.say(`❌ Falha: ${String(e.message).slice(0, 170)}`); } };
const defs = {};
for (const [cmd, name] of Object.entries(CHARS)) {
  defs[cmd] = wrap(async (c) => {
    c.react("🌸");
    const ch = await jikan("characters", name);
    const img = ch?.images?.jpg?.image_url;
    if (!ch || !img) return c.say("❌ Não encontrei imagem desse personagem.");
    await c.send({ image: { url: img }, caption: `🌸 *${ch.name}*${ch.name_kanji ? ` (${ch.name_kanji})` : ""}\n❤️ ${ch.favorites} favoritos` });
  });
}
for (const w of WAIFU) {
  defs[w] = wrap(async (c) => {
    const j = await jget(`https://api.waifu.pics/sfw/${w}`);
    await c.send({ image: { url: j.url }, caption: `🌸 ${w}` });
  });
}
export default bundle("animes", defs);
