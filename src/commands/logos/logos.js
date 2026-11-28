import { bundle } from "../../lib/ctx.js";
import { IMG_FX, imageFx, renderLogo } from "../../lib/fx.js";
import { profilePic } from "../../lib/people.js";

export const LOGOS = {
  neon: "neon", neon1: "neon", neon2: "neonpink", neon3: "neongreen", neon3d: "neonred", neondevil: "neonred", neongreen: "neongreen", efeitoneon: "neon",
  hackneon: "matrix", blackpink: "neonpink", fire: "fire", metalfire: "fire", demonfire: "lava", lava: "lava", thunder: "neon", thunderv2: "ice",
  blood: "blood", horror: "blood", halloween: "lava", demongreen: "toxic", toxic: "toxic", matrix: "matrix", glitch2: "neonpink", shadow: "dark",
  carbon: "dark", style: "purple", luxury: "gold", metalgold: "gold", "3dgold": "gold", gold: "gold", cup: "gold", lobometal: "silver",
  metalblue: "ice", areia: "wood", "3dstone": "dark", lapis: "ice", ossos: "dark", asfalto: "dark", madeira: "wood", florwooden: "wood", jeans: "ice",
  papel: "paper", gelo: "ice", neve: "ice", natal: "blood", nuvem: "ice", berry: "purple", pink: "pink", romantic: "pink", lovemsg: "pink",
  lovemsg2: "neonpink", lovemsg3: "pink", rainbow: "rainbow", smoke: "silver", vidro: "ice", break: "dark", fiction: "purple", cemiterio: "dark",
  harryp: "gold", narutologo: "fire", angelwing: "ice", angelglx: "purple", wingeffect: "neon", coffecup: "wood", coffecup2: "wood",
  txtborboleta: "purple", cattxt: "pink", gizquadro: "paper", txtquadrinhos: "game", colaq: "blood", transformer: "silver", jokerlogo: "toxic",
  logogame: "game", mascotegame: "game", fpsmascote: "game", equipemascote: "game", girlmascote: "pink", ffavatar: "game", plabe: "neon",
};
const wrap = (fn) => async (c) => { try { await fn(c); } catch (e) { await c.say(`❌ Falha: ${String(e.message).slice(0, 170)}`); } };

const defs = {};
for (const [name, style] of Object.entries(LOGOS)) {
  defs[name] = { needsArg: '"texto"', run: wrap(async (c) => {
    c.react("🎨");
    await c.send({ image: await renderLogo(c.text.slice(0, 40), style), caption: `🎨 *${c.text.slice(0, 40)}*` });
  }) };
}
for (const name of Object.keys(IMG_FX)) {
  defs[name] = wrap(async (c) => {
    c.react("🎨");
    let buf;
    const m = c.media(["image", "sticker"]);
    if (m) buf = await c.download(m);
    else buf = await profilePic(c.sock, c.target() || c.sender);
    if (!buf) return c.say("Marque uma *imagem* ou uma *pessoa* (a foto de perfil precisa estar visível).");
    await c.send({ image: await imageFx(buf, name) });
  });
}
export default bundle("logos", defs);
